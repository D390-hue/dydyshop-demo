const express = require('express');
const db = require('../config/database');
const router = express.Router();

router.post('/', async (req, res, next) => {
  const { customer_name, customer_email = '', customer_phone, country, city, address, delivery_notes = '', items } = req.body;
  if (!customer_name || !customer_phone || !country || !city || !address || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Renseignez vos coordonnées de livraison et au moins un produit.' });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const normalized = [];
    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
        throw Object.assign(new Error('Article ou quantité invalide.'), { status: 400 });
      }
      const [rows] = await conn.query(
        'SELECT id, name, price_xof, stock FROM products WHERE id=? AND is_active=1 FOR UPDATE',
        [productId]
      );
      if (!rows.length) throw Object.assign(new Error('Un produit est indisponible.'), { status: 400 });
      const p = rows[0];
      if (p.stock < quantity) throw Object.assign(new Error(`Stock insuffisant pour ${p.name}.`), { status: 400 });
      total += Number(p.price_xof) * quantity;
      normalized.push({ ...p, quantity });
    }

    const [order] = await conn.query(
      `INSERT INTO orders (user_id, customer_name, customer_email, customer_phone, country, city, address, delivery_notes, total_xof)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.session.user?.id || null, customer_name, customer_email, customer_phone, country, city, address, delivery_notes, total]
    );
    for (const p of normalized) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price_xof) VALUES (?, ?, ?, ?, ?)',
        [order.insertId, p.id, p.name, p.quantity, p.price_xof]
      );
      await conn.query('UPDATE products SET stock=stock-? WHERE id=?', [p.quantity, p.id]);
    }
    await conn.commit();
    res.status(201).json({
      order_id: order.insertId,
      total_xof: total,
      message: 'Commande enregistrée. DydyShop doit confirmer les frais et délais de livraison avant expédition.'
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally { conn.release(); }
});

module.exports = router;
