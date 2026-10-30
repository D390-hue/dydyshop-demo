const fs = require('node:fs/promises');
const path = require('node:path');
const db = require('../backend/config/database');

async function main() {
  const [boutiques] = await db.query(`
    SELECT id, name, slug, description, logo_url, is_active, created_at
    FROM boutiques
    ORDER BY id
  `);
  const [products] = await db.query(`
    SELECT id, boutique_id, name, description, category, price_xof, stock,
           image_url, is_active, created_at
    FROM products
    ORDER BY id
  `);

  const snapshot = {
    generatedAt: new Date().toISOString(),
    boutiques,
    products
  };
  const output = path.join(__dirname, '..', 'database', 'demo-catalog.json');
  await fs.writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

  console.log(`Catalogue de démo prêt : ${boutiques.length} boutique(s), ${products.length} produit(s).`);
  console.log('Aucune commande, aucun compte client et aucun contact de boutique exportés.');
}

main()
  .catch(error => {
    console.error('Export du catalogue impossible :', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
