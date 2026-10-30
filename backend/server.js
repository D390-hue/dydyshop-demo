require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./config/database');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isDemoMode = process.env.DEMO_MODE === 'true';

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') {
  // Render termine HTTPS au proxy avant de transmettre les requêtes à Node.
  app.set('trust proxy', 1);
}

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
  console.error('Erreur : SESSION_SECRET doit contenir au moins 32 caractères.');
  process.exit(1);
}

app.use(session({
  name: 'dydyshop.sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.get('/api/config', (req, res) => {
  res.set('Cache-Control', 'no-store').json({ demo: isDemoMode });
});

if (isDemoMode) {
  app.get('/admin.html', (req, res) => res.sendStatus(404));
  app.use('/api/auth', (req, res) => res.status(404).json({ error: 'Fonction indisponible dans cette démo.' }));
  app.use('/api/admin', (req, res) => res.status(404).json({ error: 'Fonction indisponible dans cette démo.' }));
  app.use('/api/commandes', (req, res) => res.status(403).json({
    error: 'Démo de consultation : aucune commande réelle ne peut être envoyée.'
  }));
}

app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/api', require('./routes/catalogue'));
app.use('/api/currency', require('./routes/devises'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/commandes', require('./routes/orders'));

app.get('/api/sante', async (req, res, next) => {
  try { await db.query('SELECT 1'); res.json({ ok: true, service: 'DydyShop API' }); }
  catch (err) { next(err); }
});

app.use((err, req, res, next) => {
  console.error(err);
  const databaseBusy = ['ER_LOCK_WAIT_TIMEOUT', 'ER_LOCK_DEADLOCK'].includes(err.code);
  const status = err.status || (databaseBusy ? 503 : err.code === 'ER_DUP_ENTRY' ? 409 : 500);
  const message = databaseBusy
    ? 'La boutique est momentanément occupée. Votre panier est conservé; veuillez réessayer dans quelques instants.'
    : status === 500
      ? 'Une erreur serveur est survenue.'
      : err.message;
  res.status(status).json({ error: message });
});

async function bootstrap() {
  try {
    if (isDemoMode) {
      const { prepareDemoDatabase } = require('./demo-mode');
      const imported = await prepareDemoDatabase();
      console.log(`Démo prête : ${imported.products} produits et ${imported.boutiques} boutiques.`);
    }

    if (!isDemoMode && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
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
