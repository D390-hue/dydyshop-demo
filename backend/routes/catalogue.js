const express = require('express');
const db = require('../config/database');
const router = express.Router();

router.get('/boutiques', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT b.id, b.name, b.slug, b.description, b.logo_url, b.whatsapp,
       COUNT(p.id) AS product_count
       FROM boutiques b LEFT JOIN products p ON p.boutique_id=b.id AND p.is_active=1
       WHERE b.is_active=1 GROUP BY b.id ORDER BY b.name`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/produits', async (req, res, next) => {
  try {
    const { q = '', category = '', boutique = '' } = req.query;
    const where = ['p.is_active=1', 'b.is_active=1'];
    const params = [];
    if (q) {
      where.push('(p.name LIKE ? OR p.description LIKE ? OR b.name LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (category) { where.push('p.category=?'); params.push(category); }
    if (boutique) { where.push('b.slug=?'); params.push(boutique); }
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.description, p.category, p.price_xof, p.stock,
       p.image_url, b.name AS boutique_name, b.slug AS boutique_slug, b.whatsapp
       FROM products p JOIN boutiques b ON b.id=p.boutique_id
       WHERE ${where.join(' AND ')} ORDER BY p.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (err) { next(err); }
});

module.exports = router;
