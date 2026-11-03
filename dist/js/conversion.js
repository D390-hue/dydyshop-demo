(() => {
  const select = document.getElementById('currencySelect');
  const status = document.getElementById('currencyStatus');

  if (!select) return;

  const API = '/api/currency';
  const STORAGE_KEY = 'dydyshop_currency';
  const currencyNames = {
    XOF: 'Franc CFA', EUR: 'Euro', USD: 'Dollar américain',
    MAD: 'Dirham marocain', GBP: 'Livre sterling', CAD: 'Dollar canadien',
    CHF: 'Franc suisse', JPY: 'Yen japonais'
  };
  let currentCurrency = 'XOF';
  let updateSequence = 0;
  const conversionCache = new Map();

  function formatPrice(amount, currency) {
    if (currency === 'XOF') return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount) + ' FCFA';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'XOF' ? 0 : 2
    }).format(amount);
  }

  async function loadCurrencies() {
    const response = await fetch(`${API}/devises`);
    if (!response.ok) throw new Error('Liste des devises indisponible.');

    const data = await response.json();
    const currencies = data.devises || [];
    if (!currencies.includes('XOF')) currencies.unshift('XOF');

    select.replaceChildren(...currencies.map(currency => {
      const option = document.createElement('option');
      option.value = currency;
      option.textContent = currencyNames[currency]
        ? `${currency} — ${currencyNames[currency]}`
        : currency;
      return option;
    }));

    const saved = localStorage.getItem(STORAGE_KEY);
    select.value = currencies.includes(saved) ? saved : 'XOF';
    select.disabled = currencies.length < 2;
  }

  async function convertAmount(amount, currency) {
    if (currency === 'XOF') return Number(amount);

    const key = `${Number(amount)}:${currency}`;
    if (conversionCache.has(key)) return conversionCache.get(key);

    const request = (async () => {
      const params = new URLSearchParams({ montant: String(amount), devise: currency });
      const response = await fetch(`${API}/convertir?${params}`);
      if (!response.ok) throw new Error(`Conversion vers ${currency} indisponible.`);

      const data = await response.json();
      const converted = Number(data.montantConverti);
      if (!Number.isFinite(converted)) throw new Error('Montant converti invalide.');
      return converted;
    })();

    conversionCache.set(key, request);
    try {
      return await request;
    } catch (error) {
      conversionCache.delete(key);
      throw error;
    }
  }

  async function updatePrices() {
    const sequence = ++updateSequence;
    const currency = select.value || 'XOF';
    const elements = [...document.querySelectorAll('[data-price-xof]')];

    try {
      const converted = await Promise.all(elements.map(element =>
        convertAmount(Number(element.dataset.priceXof), currency)
      ));

      if (sequence !== updateSequence) return;
      elements.forEach((element, index) => {
        element.textContent = formatPrice(converted[index], currency);
      });
      currentCurrency = currency;
      localStorage.setItem(STORAGE_KEY, currency);
      if (status) status.textContent = '';
    } catch (error) {
      if (sequence !== updateSequence) return;
      elements.forEach(element => {
        element.textContent = formatPrice(Number(element.dataset.priceXof), 'XOF');
      });
      select.value = 'XOF';
      currentCurrency = 'XOF';
      localStorage.setItem(STORAGE_KEY, 'XOF');
      if (status) status.textContent = 'Conversion indisponible : les prix restent affichés en XOF.';
      console.error('Devises :', error.message);
    }
  }

  select.addEventListener('change', updatePrices);

  loadCurrencies()
    .then(updatePrices)
    .catch(error => {
      select.replaceChildren(new Option('XOF — Franc CFA', 'XOF'));
      select.value = 'XOF';
      select.disabled = true;
      if (status) status.textContent = 'Conversion indisponible : les prix sont affichés en XOF.';
      console.error('Devises :', error.message);
    });

  window.DydyCurrency = {
    formatPrice,
    convertAmount,
    updatePrices,
    getCurrentCurrency: () => currentCurrency
  };
})();
