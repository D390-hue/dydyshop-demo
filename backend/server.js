require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./config/database');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: 'dydyshop.sid',
  secret: process.env.SESSION_SECRET || 'change-this-secret-before-deployment',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/api', require('./routes/catalogue'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/commandes', require('./routes/orders'));

app.get('/api/sante', async (req, res, next) => {
  try { await db.query('SELECT 1'); res.json({ ok: true, service: 'DydyShop API' }); }
  catch (err) { next(err); }
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.code === 'ER_DUP_ENTRY' ? 409 : 500);
  res.status(status).json({ error: status === 500 ? 'Une erreur serveur est survenue.' : err.message });
});

async function bootstrap() {
  try {
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const [existing] = await db.query('SELECT id FROM users WHERE email=? LIMIT 1', [process.env.ADMIN_EMAIL.toLowerCase()]);
      if (!existing.length) {
        const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
        await db.query('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
          ['Administrateur DydyShop', process.env.ADMIN_EMAIL.toLowerCase(), hash, 'admin']);
        console.log(`Compte administrateur initial créé : ${process.env.ADMIN_EMAIL}`);
      }
    }
    app.listen(PORT, () => console.log(`DydyShop disponible sur http://localhost:${PORT}`));
  } catch (err) {
    console.error('Impossible de démarrer. Vérifiez MySQL et le fichier .env.', err.message);
    process.exit(1);
  }
}
bootstrap();
