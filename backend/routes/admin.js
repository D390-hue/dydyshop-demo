const express = require('express');
const db = require('../config/database');
const requireAdmin = require('../middleware/requireAdmin');
const router = express.Router();

router.use(requireAdmin);


router.get('/produits', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.boutique_id, p.name, p.description, p.category,
              p.price_xof, p.stock, p.image_url, p.is_active,
              b.name AS boutique_name
       FROM products p
       LEFT JOIN boutiques b ON b.id = p.boutique_id
       ORDER BY p.id DESC`
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});



router.post('/produits', async (req, res, next) => {
  try {
    const {
      boutique_id,
      name,
      description = '',
      category = 'Pagne',
      price_xof,
      stock = 0,
      image_url = ''
    } = req.body;

    const boutiqueId = Number(boutique_id);
    const price = Number(price_xof);
    const quantity = Number(stock);

    if (
      !Number.isSafeInteger(boutiqueId) ||
      boutiqueId <= 0 ||
      typeof name !== 'string' ||
      !name.trim() ||
      price_xof === undefined ||
      price_xof === null ||
      price_xof === '' ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0
    ) {
      return res.status(400).json({
        error: 'Boutique, nom, prix supérieur à zéro et stock doivent être valides.'
      });
    }

    const [shops] = await db.query(
      'SELECT id FROM boutiques WHERE id = ?',
      [boutiqueId]
    );

    if (!shops.length) {
      return res.status(400).json({ error: 'Boutique introuvable.' });
    }

    const [result] = await db.query(
      `INSERT INTO products
       (boutique_id, name, description, category, price_xof, stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        boutiqueId,
        name.trim(),
        description,
        category,
        price,
        quantity,
        image_url
      ]
    );

    return res.status(201).json({
      id: result.insertId,
      message: 'Produit ajouté.'
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/produits/:id', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Identifiant produit invalide.' });
    }

    const allowed = [
      'name',
      'description',
      'category',
      'price_xof',
      'stock',
      'image_url',
      'is_active'
    ];

    const fields = allowed.filter(key => req.body[key] !== undefined);

    if (!fields.length) {
      return res.status(400).json({
        error: 'Aucune modification fournie.'
      });
    }

    const values = [];

    for (const key of fields) {
      const value = req.body[key];

      if (key === 'name' || key === 'category') {
        if (typeof value !== 'string' || !value.trim()) {
          return res.status(400).json({
            error: `${key} doit être un texte non vide.`
          });
        }
        values.push(value.trim());
      } else if (key === 'description' || key === 'image_url') {
        if (typeof value !== 'string') {
          return res.status(400).json({
            error: `${key} doit être un texte.`
          });
        }
        values.push(value);
      } else if (key === 'price_xof') {
        const price = Number(value);
        if (
          value === '' ||
          value === null ||
          !Number.isFinite(price) ||
          price <= 0
        ) {
          return res.status(400).json({ error: 'Prix invalide.' });
        }
        values.push(price);
      } else if (key === 'stock') {
        const stock = Number(value);
        if (
          value === '' ||
          value === null ||
          !Number.isSafeInteger(stock) ||
          stock < 0
        ) {
          return res.status(400).json({ error: 'Stock invalide.' });
        }
        values.push(stock);
      } else if (key === 'is_active') {
        if (![true, false, 0, 1].includes(value)) {
          return res.status(400).json({
            error: 'is_active doit être vrai ou faux.'
          });
        }
        values.push(value === true || value === 1 ? 1 : 0);
      }
    }

    const [result] = await db.query(
      `UPDATE products
       SET ${fields.map(key => `${key} = ?`).join(', ')}
       WHERE id = ?`,
      [...values, productId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ error: 'Produit introuvable.' });
    }

    return res.json({ message: 'Produit modifié.' });
  } catch (err) {
    next(err);
  }
});


router.delete('/produits/:id', async (req, res, next) => {
  try {
    const [result] = await db.query('UPDATE products SET is_active=0 WHERE id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Produit introuvable.' });
    res.json({ message: 'Produit désactivé.' });
  } catch (err) { next(err); }
});

router.get('/commandes', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200');
    res.json(rows);
  } catch (err) { next(err); }
});

router.patch('/commandes/:id/statut', async (req, res, next) => {
  try {
    const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Statut invalide.' });
    const [result] = await db.query('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Commande introuvable.' });
    res.json({ message: 'Statut mis à jour.' });
  } catch (err) { next(err); }
});

module.exports = router;
