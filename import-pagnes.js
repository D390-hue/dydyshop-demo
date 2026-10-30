
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const db = require('./backend/config/database');

async function importerPagnes() {
  try {
    const dossierImages = path.join(
      __dirname,
      'frontend',
      'images'
    );

    if (!fs.existsSync(dossierImages)) {
      throw new Error(
        'Le dossier frontend/images est introuvable.'
      );
    }

    const extensionsAutorisees = [
      '.jpg',
      '.jpeg',
      '.png',
      '.webp'
    ];

    const fichiers = fs.readdirSync(dossierImages)
      .filter(fichier =>
        extensionsAutorisees.includes(
          path.extname(fichier).toLowerCase()
        )
      )
      .sort();

    if (fichiers.length === 0) {
      console.log('Aucune photo trouvée.');
      return;
    }

    const [boutiques] = await db.execute(
      'SELECT id FROM boutiques WHERE slug = ? LIMIT 1',
      ['dydyshop-selection']
    );

    if (boutiques.length === 0) {
      throw new Error(
        'Boutique dydyshop-selection introuvable dans MySQL.'
      );
    }

    const shopId = boutiques[0].id;
    let ajoutes = 0;
    let ignores = 0;

    const [pagneNumberRows] = await db.execute(
      "SELECT MAX(CAST(SUBSTRING(name, 17) AS UNSIGNED)) AS max_number FROM products WHERE category = 'Pagne' AND name REGEXP '^Collection Dydy [0-9]{3}$'"
    );
    let prochainNumero = Number(pagneNumberRows[0].max_number || 0) + 1;
    if (prochainNumero === 70) prochainNumero++;

    for (let i = 0; i < fichiers.length; i++) {
      const fichier = fichiers[i];
      const imageUrl = '/images/' + encodeURIComponent(fichier);

      const [existants] = await db.execute(
        'SELECT id FROM products WHERE image_url = ? LIMIT 1',
        [imageUrl]
      );

      if (existants.length > 0) {
        ignores++;
        continue;
      }

      const numero = String(prochainNumero++).padStart(3, '0');

      await db.execute(
        `INSERT INTO products
(boutique_id, name, description, price_xof, stock, category, image_url)
VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          shopId,
          `Collection Dydy ${numero}`,
          'Prix unique : 7 500 FCFA. Le métrage disponible est indiqué sur la fiche.',
          7500,
          0,
          'Pagne',
          imageUrl
        ]
      );

      ajoutes++;
      console.log(`Ajouté : ${fichier}`);
    }

    console.log('\nImportation terminée !');
    console.log(`Photos trouvées : ${fichiers.length}`);
    console.log(`Nouveaux produits : ${ajoutes}`);
    console.log(`Photos déjà enregistrées : ${ignores}`);
    console.log('Les nouveaux pagnes ont un prix de 7 500 FCFA. Renseigne leur métrage avant la vente.');
  } catch (erreur) {
    console.error('Erreur pendant l’importation :', erreur.message);
    process.exitCode = 1;
  } finally {
    if (typeof db.end === 'function') {
      await db.end();
    }
  }
}

importerPagnes();
