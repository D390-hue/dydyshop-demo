const express = require('express');
const db = require('../config/database');
const requireAdmin = require('../middleware/requireAdmin');
const router = express.Router();

router.use(requireAdmin);

router.post('/boutiques', async (req, res, next) => {
  try {
    const { name, slug, description = '', logo_url = '', whatsapp = '' } = req.body;
    if (!name || !slug) return res.status(400).json({ error: 'Le nom et le slug sont obligatoires.' });
    const [result] = await db.query(
      'INSERT INTO boutiques (name, slug, description, logo_url, whatsapp) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), slug.trim().toLowerCase(), description, logo_url, whatsapp]
    );
    res.status(201).json({ id: result.insertId, message: 'Boutique créée.' });
  } catch (err) { next(err); }
});

router.post('/produits', async (req, res, next) => {
  try {
    const { boutique_id, name, description = '', category = 'Pagne', price_xof, stock = 0, image_url = '' } = req.body;
    if (!boutique_id || !name || price_xof === undefined || Number(price_xof) < 0) {
      return res.status(400).json({ error: 'Boutique, nom et prix valide sont obligatoires.' });
    }
    const [result] = await db.query(
      `INSERT INTO products (boutique_id, name, description, category, price_xof, stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [boutique_id, name.trim(), description, category, Number(price_xof), Math.max(0, Number(stock)), image_url]
    );
    res.status(201).json({ id: result.insertId, message: 'Produit ajouté.' });
  } catch (err) { next(err); }
});

router.patch('/produits/:id', async (req, res, next) => {
  try {
    const allowed = ['name', 'description', 'category', 'price_xof', 'stock', 'image_url', 'is_active'];
    const fields = allowed.filter(k => req.body[k] !== undefined);
    if (!fields.length) return res.status(400).json({ error: 'Aucune modification fournie.' });
    const values = fields.map(k => req.body[k]);
    const [result] = await db.query(
      `UPDATE products SET ${fields.map(k => `${k}=?`).join(', ')} WHERE id=?`,
      [...values, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Produit introuvable.' });
    res.json({ message: 'Produit modifié.' });
  } catch (err) { next(err); }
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
