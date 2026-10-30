
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/database');

const router = express.Router();

router.get('/moi', (req, res) => {
  res.json({ user: req.session.user || null });
});

router.post('/inscription', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        error: 'Nom, email valide et mot de passe de 8 à 128 caractères requis.'
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Adresse email invalide.' });
    }

    const hash = await bcrypt.hash(password, 12);

    const [result] = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [normalizedName, normalizedEmail, hash, 'customer']
    );

    // Régénérer la session avant d'authentifier le nouvel utilisateur
    req.session.regenerate(err => {
      if (err) return next(err);

      req.session.user = {
        id: result.insertId,
        name: normalizedName,
        email: normalizedEmail,
        role: 'customer'
      };

      req.session.save(saveErr => {
        if (saveErr) return next(saveErr);
        return res.status(201).json({ user: req.session.user });
      });
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
    }
    next(err);
  }
});

router.post('/connexion', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password ||
      password.length > 128
    ) {
      return res.status(400).json({ error: 'Email et mot de passe requis.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [rows] = await db.query(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (
      !rows.length ||
      !(await bcrypt.compare(password, rows[0].password_hash))
    ) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect.'
      });
    }

    const user = rows[0];

    req.session.regenerate(err => {
      if (err) return next(err);

      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      };

      req.session.save(saveErr => {
        if (saveErr) return next(saveErr);
        return res.json({ user: req.session.user });
      });
    });
  } catch (err) {
    next(err);
  }
});

router.post('/deconnexion', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);

    res.clearCookie('dydyshop.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });

    return res.json({ message: 'Déconnexion réussie.' });
  });
});

module.exports = router;
