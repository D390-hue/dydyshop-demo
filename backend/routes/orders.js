
const express = require('express');
const db = require('../config/database');

const router = express.Router();

router.post('/', async (req, res, next) => {
  const {
    customer_name,
    customer_email = '',
    customer_phone,
    country,
    city,
    address,
    delivery_notes = '',
    items
  } = req.body;

  // Vérifier les informations de livraison
  const requiredFields = [
    customer_name,
    customer_phone,
    country,
    city,
    address
  ];

  if (
    requiredFields.some(value => typeof value !== 'string' || !value.trim()) ||
    typeof customer_email !== 'string' ||
    typeof delivery_notes !== 'string' ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({
      error: 'Renseignez correctement vos coordonnées de livraison et au moins un produit.'
    });
  }

  // Regrouper les lignes qui concernent le même produit
  const quantities = new Map();

  for (const item of items) {
    const productId = Number(item?.product_id);
    const quantity = Number(item?.quantity);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        error: 'Produit ou quantité invalide.'
      });
    }

    const newQuantity = (quantities.get(productId) || 0) + quantity;

    if (!Number.isSafeInteger(newQuantity)) {
      return res.status(400).json({
        error: 'Quantité totale invalide.'
      });
    }

    quantities.set(productId, newQuantity);
  }

  let conn;
  let transactionStarted = false;

  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    transactionStarted = true;

    let total = 0;
    const normalized = [];

    for (const [productId, quantity] of quantities) {
      const [rows] = await conn.query(
        `SELECT id, name, price_xof, stock
         FROM products
         WHERE id = ? AND is_active = 1
         FOR UPDATE`,
        [productId]
      );

      if (!rows.length) {
        throw Object.assign(
          new Error('Un produit est indisponible.'),
          { status: 400 }
        );
      }

      const product = rows[0];
      const stock = Number(product.stock);
      const price = Number(product.price_xof);

      if (!Number.isFinite(price) || price <= 0) {
        throw Object.assign(
          new Error(`Le prix de ${product.name} doit être renseigné avant la commande.`),
          { status: 400 }
        );
      }

      if (!Number.isSafeInteger(stock) || stock < quantity) {
        throw Object.assign(
          new Error(`Stock insuffisant pour ${product.name}.`),
          { status: 400 }
        );
      }

      total += price * quantity;

      if (!Number.isSafeInteger(total)) {
        throw new Error('Le montant total est trop élevé.');
      }

      normalized.push({
        id: product.id,
        name: product.name,
        price_xof: product.price_xof,
        quantity
      });
    }

    const [order] = await conn.query(
      `INSERT INTO orders (
        user_id, customer_name, customer_email, customer_phone,
        country, city, address, delivery_notes, total_xof
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.session.user?.id || null,
        customer_name.trim(),
        customer_email.trim(),
        customer_phone.trim(),
        country.trim(),
        city.trim(),
        address.trim(),
        delivery_notes.trim(),
        total
      ]
    );

    for (const product of normalized) {
      await conn.query(
        `INSERT INTO order_items (
          order_id, product_id, product_name, quantity, unit_price_xof
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          order.insertId,
          product.id,
          product.name,
          product.quantity,
          product.price_xof
        ]
      );

      await conn.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [product.quantity, product.id]
      );
    }

    await conn.commit();
    transactionStarted = false;

    return res.status(201).json({
      order_id: order.insertId,
      total_xof: total,
      message: 'Commande enregistrée. DydyShop doit confirmer les frais et délais de livraison avant expédition.'
    });
  } catch (err) {
    if (conn && transactionStarted) {
      try {
        await conn.rollback();
      } catch (rollbackError) {
        console.error(
          'Erreur lors du rollback :',
          rollbackError.message
        );
      }
    }

    console.error('ERREUR CRÉATION COMMANDE :', {
      message: err.message,
      code: err.code,
      sqlMessage: err.sqlMessage,
      status: err.status
    });

    if (err.status) {
      return res.status(err.status).json({
        error: err.message
      });
    }

    return next(err);
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
