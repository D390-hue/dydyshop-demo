require('dotenv').config();

const db = require('./backend/config/database');

const visualProducts = [
  {
    name: 'Collection Dydy F-001',
    category: 'Fancy',
    description: 'Visuel illustratif pour la catégorie Fancy. Ce visuel ne représente pas un article disponible. Prix et stock à renseigner.',
    image: '/images/categories/fancy-illustration.jpg'
  }
];

async function importerCategories() {
  try {
    const [boutiques] = await db.execute(
      'SELECT id FROM boutiques WHERE slug = ? LIMIT 1',
      ['dydyshop-selection']
    );

    if (!boutiques.length) {
      throw new Error('Boutique dydyshop-selection introuvable dans MySQL.');
    }

    for (const product of visualProducts) {
      const [existing] = await db.execute(
        'SELECT id FROM products WHERE category = ? AND (image_url = ? OR name = ?) LIMIT 1',
        [product.category, product.image, product.name]
      );

      if (existing.length) {
        console.log(`${product.category} : déjà présente`);
        continue;
      }

      await db.execute(
        `INSERT INTO products
          (boutique_id, name, description, category, price_xof, stock, image_url)
         VALUES (?, ?, ?, ?, 0, 0, ?)`,
        [boutiques[0].id, product.name, product.description, product.category, product.image]
      );
      console.log(`${product.category} : ajoutée`);
    }
  } catch (error) {
    if (error.code === 'ER_LOCK_WAIT_TIMEOUT') {
      console.error('Une transaction MySQL bloque les produits. Validez ou annulez cette transaction, puis relancez `node import-categories.js`.');
    } else {
      console.error('Erreur pendant l’ajout des catégories :', error.message);
    }
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

importerCategories();
