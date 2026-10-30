
const express = require('express');

const {
  BASE_CURRENCY,
  getRates,
  convertFromXOF,
} = require('../services/currency');

const router = express.Router();

// GET /api/currency/devises
router.get('/devises', async (req, res) => {
  try {
    const rates = await getRates();

    res.json({
      deviseReference: BASE_CURRENCY,
      devises: Object.keys(rates).sort(),
    });
  } catch (error) {
    console.error('Erreur devises :', error.message);

    res.status(503).json({
      error: 'Les devises sont temporairement indisponibles.',
    });
  }
});

// GET /api/currency/convertir?montant=7500&devise=EUR
router.get('/convertir', async (req, res) => {
  try {
    const { montant, devise } = req.query;

    if (
      montant === undefined ||
      String(montant).trim() === '' ||
      !devise
    ) {
      return res.status(400).json({
        error: 'Les paramètres montant et devise sont obligatoires.',
      });
    }

    const montantXOF = Number(montant);

    if (!Number.isFinite(montantXOF) || montantXOF < 0) {
      return res.status(400).json({
        error: 'Le montant doit être un nombre positif ou nul.',
      });
    }

    const deviseCible = String(devise).toUpperCase();

    const montantConverti = await convertFromXOF(
      montantXOF,
      deviseCible
    );

    res.json({
      montantXOF,
      deviseReference: BASE_CURRENCY,
      deviseCible,
      montantConverti,
    });
  } catch (error) {
    console.error('Erreur conversion :', error.message);

    res.status(503).json({
      error: 'Conversion indisponible pour cette devise.',
    });
  }
});

module.exports = router;
