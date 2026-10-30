
const BASE_CURRENCY = 'XOF';
const API_URL = 'https://api.frankfurter.dev/v2';

let cachedRates = null;
let cacheExpiresAt = 0;

async function getRates() {
  if (cachedRates && Date.now() < cacheExpiresAt) {
    return cachedRates;
  }

  const response = await fetch(
    `${API_URL}/rates?base=EUR`
  );

  if (!response.ok) {
    throw new Error('Service de taux de change indisponible.');
  }

  const data = await response.json();

  // Frankfurter fournit des taux par rapport à l'euro.
  const rates = { EUR: 1 };

  for (const item of data) {
    rates[item.quote] = Number(item.rate);
  }

  if (!rates.XOF) {
    throw new Error('Le taux XOF est indisponible.');
  }

  cachedRates = rates;
  cacheExpiresAt = Date.now() + 60 * 60 * 1000;

  return rates;
}

async function convertFromXOF(amount, targetCurrency) {
  const value = Number(amount);
  const currency = String(targetCurrency || '').toUpperCase();

  if (!Number.isFinite(value) || value < 0) {
    throw new Error('Montant invalide.');
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error('Code devise invalide.');
  }

  const rates = await getRates();
  const targetRate = rates[currency];

  if (!targetRate) {
    throw new Error(`Devise non disponible : ${currency}`);
  }

  // Taux exprimés par rapport à EUR.
  return Number((value * targetRate / rates[BASE_CURRENCY]).toFixed(2));
}

module.exports = {
  BASE_CURRENCY,
  getRates,
  convertFromXOF,
};
