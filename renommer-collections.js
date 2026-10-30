require('dotenv').config();

const db = require('./backend/config/database');

const romanNumerals = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
];

function toRomanNumeral(value) {
  let number = value;
  let numeral = '';

  for (const [amount, symbol] of romanNumerals) {
    while (number >= amount) {
      numeral += symbol;
      number -= amount;
    }
  }

  return numeral;
}

async function renameCollections() {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [products] = await connection.execute(
      'SELECT id, category FROM products ORDER BY category, id FOR UPDATE'
    );

    const categoryIndexes = new Map();
    const totals = new Map();

    for (const product of products) {
      const category = product.category;
      const index = categoryIndexes.get(category) || 0;
      let collectionNumber;

      if (category === 'Pagne') {
        const pagneNumber = index + 1 >= 70 ? index + 2 : index + 1;
        collectionNumber = String(pagneNumber).padStart(3, '0');
      } else if (category === 'Kente') {
        const alphabetIndex = index % 26;
        const series = String(Math.floor(index / 26)).padStart(2, '0');
        collectionNumber = `${series}${String.fromCharCode(65 + alphabetIndex)}`;
      } else if (category === 'Wax') {
        collectionNumber = toRomanNumeral(index + 1);
      } else if (category === 'Fancy') {
        collectionNumber = `F-${String(index + 1).padStart(3, '0')}`;
      } else {
        continue;
      }

      await connection.execute(
        `UPDATE products
         SET name = ?, price_xof = CASE WHEN ? = 'Pagne' THEN 7500 ELSE price_xof END
         WHERE id = ? AND category = ?`,
        [`Collection Dydy ${collectionNumber}`, category, product.id, category]
      );

      categoryIndexes.set(category, index + 1);
      totals.set(category, (totals.get(category) || 0) + 1);
    }

    await connection.commit();

    for (const [category, count] of totals) {
      console.log(`${category} : ${count} nom(s) mis à jour`);
    }
  } catch (error) {
    await connection.rollback();
    console.error('Erreur de renommage :', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await db.end();
  }
}

renameCollections();
