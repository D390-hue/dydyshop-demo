const fs = require('node:fs');
const path = require('node:path');
const db = require('./config/database');

const catalogPath = path.join(__dirname, '..', 'database', 'demo-catalog.json');

async function prepareDemoDatabase() {
  if (!fs.existsSync(catalogPath)) {
    throw new Error('Le catalogue de démo manque. Lancez npm run demo:export avant le déploiement.');
  }

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

  await db.query(`CREATE TABLE IF NOT EXISTS boutiques (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    description TEXT,
    logo_url VARCHAR(500),
    whatsapp VARCHAR(30) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

  await db.query(`CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    boutique_id INT NOT NULL,
    name VARCHAR(180) NOT NULL,
    description TEXT,
    category VARCHAR(100) DEFAULT 'Pagne',
    price_xof DECIMAL(12,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    image_url VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_products_boutique FOREIGN KEY (boutique_id) REFERENCES boutiques(id)
      ON DELETE CASCADE
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

  for (const boutique of catalog.boutiques) {
    await db.query(`
      INSERT INTO boutiques (id, name, slug, description, logo_url, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name=VALUES(name), description=VALUES(description), logo_url=VALUES(logo_url),
        is_active=VALUES(is_active)
    `, [
      boutique.id, boutique.name, boutique.slug, boutique.description,
      boutique.logo_url, boutique.is_active, boutique.created_at
    ]);
  }

  for (const product of catalog.products) {
    await db.query(`
      INSERT INTO products
        (id, boutique_id, name, description, category, price_xof, stock, image_url, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        boutique_id=VALUES(boutique_id), name=VALUES(name), description=VALUES(description),
        category=VALUES(category), price_xof=VALUES(price_xof), stock=VALUES(stock),
        image_url=VALUES(image_url), is_active=VALUES(is_active)
    `, [
      product.id, product.boutique_id, product.name, product.description,
      product.category, product.price_xof, product.stock, product.image_url,
      product.is_active, product.created_at
    ]);
  }

  return { boutiques: catalog.boutiques.length, products: catalog.products.length };
}

module.exports = { prepareDemoDatabase };
