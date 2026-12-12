const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const router = express.Router();

router.get('/moi', (req, res) => res.json({ user: req.session.user || null }));

router.post('/inscription', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ error: 'Nom, email et mot de passe (8 caractères minimum) requis.' });
    }
    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hash, 'customer']
    );
    req.session.user = { id: result.insertId, name: name.trim(), email: email.trim().toLowerCase(), role: 'customer' };
    res.status(201).json({ user: req.session.user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
    next(err);
  }
});

router.post('/connexion', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT id, name, email, password_hash, role FROM users WHERE email=? LIMIT 1', [(email || '').trim().toLowerCase()]);
    if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash))) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    }
    const user = rows[0];
    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
      res.json({ user: req.session.user });
    });
  } catch (err) { next(err); }
});

router.post('/deconnexion', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie('dydyshop.sid');
    res.json({ message: 'Déconnexion réussie.' });
  });
});

module.exports = router;
