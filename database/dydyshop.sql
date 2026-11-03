CREATE DATABASE IF NOT EXISTS dydyshop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dydyshop;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','customer') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS boutiques (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  description TEXT,
  logo_url VARCHAR(500),
  whatsapp VARCHAR(30),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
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
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  customer_name VARCHAR(160) NOT NULL,
  customer_email VARCHAR(190),
  customer_phone VARCHAR(40) NOT NULL,
  country VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  delivery_notes TEXT,
  total_xof DECIMAL(12,2) NOT NULL,
  status ENUM('pending','confirmed','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(180) NOT NULL,
  quantity INT NOT NULL,
  unit_price_xof DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Données de démonstration (images distantes à remplacer par vos propres photos)
INSERT IGNORE INTO boutiques (name, slug, description, whatsapp)
VALUES ('DydyShop Sélection', 'dydyshop-selection', 'Une sélection de pagnes africains disponibles au Togo, avec livraison internationale à confirmer selon la destination.', '22890000000');

-- Fancy conserve son visuel de démonstration ; Wax et Kente ne sont pas importés.
INSERT INTO products (boutique_id, name, description, category, price_xof, stock, image_url)
SELECT b.id, 'Collection Dydy F-001', 'Visuel illustratif pour la catégorie Fancy. Ce visuel ne représente pas un article disponible. Prix et stock à renseigner.', 'Fancy', 0, 0, '/images/categories/fancy-illustration.jpg'
FROM boutiques b WHERE b.slug='dydyshop-selection'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.image_url='/images/categories/fancy-illustration.jpg' AND p.category='Fancy');

SELECT id, name, price_xof, stock, image_url
FROM products;
