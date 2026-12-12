const money = value => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(value)) + ' FCFA';
let products = [];
let cart = JSON.parse(localStorage.getItem('dydyshop_cart') || '[]');
let cartModal;

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('year').textContent = new Date().getFullYear();
  cartModal = new bootstrap.Modal(document.getElementById('cartModal'));
  document.getElementById('searchButton').addEventListener('click', loadProducts);
  document.getElementById('searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') loadProducts(); });
  document.getElementById('cartButton').addEventListener('click', () => { renderCart(); cartModal.show(); });
  document.getElementById('checkoutForm').addEventListener('submit', checkout);
  await Promise.all([loadShops(), loadProducts()]);
  updateCartCount();
});

async function getJSON(url, options = {}) {
  const response = await fetch(url, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Une erreur est survenue.');
  return data;
}

async function loadShops() {
  const target = document.getElementById('shops');
  try {
    const shops = await getJSON('/api/boutiques');
    if (!shops.length) { target.innerHTML = '<div class="col-12"><div class="empty-state">Les boutiques seront bientôt disponibles.</div></div>'; return; }
    target.innerHTML = shops.map(shop => `<div class="col-md-6 col-lg-4"><article class="shop-card"><div class="shop-symbol">✦</div><div class="card-body"><h3 class="h5 fw-bold">${escapeHTML(shop.name)}</h3><p class="text-secondary small">${escapeHTML(shop.description || 'Découvrez notre sélection de pagnes.')}</p><div class="d-flex justify-content-between align-items-center"><span class="product-meta">${shop.product_count} produit(s)</span><button class="btn btn-sm btn-outline-dark" onclick="filterByShop('${escapeAttr(shop.slug)}')">Voir les pagnes</button></div></div></article></div>`).join('');
  } catch (e) { target.innerHTML = `<div class="col-12"><div class="empty-state">${escapeHTML(e.message)} Vérifiez que le serveur est lancé.</div></div>`; }
}

async function loadProducts() {
  const target = document.getElementById('products');
  target.innerHTML = '<div class="col-12"><p>Chargement…</p></div>';
  const params = new URLSearchParams();
  const q = document.getElementById('searchInput').value.trim();
  const category = document.getElementById('categoryInput').value;
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (window.selectedShop) params.set('boutique', window.selectedShop);
  try {
    products = await getJSON('/api/produits?' + params.toString());
    if (!products.length) { target.innerHTML = '<div class="col-12"><div class="empty-state">Aucun pagne trouvé. Essayez une autre recherche.</div></div>'; return; }
    target.innerHTML = products.map(p => `<div class="col-sm-6 col-lg-4"><article class="product-card"><img class="product-img" src="${escapeAttr(p.image_url || '')}" alt="${escapeAttr(p.name)}" onerror="this.src='https://placehold.co/700x500/f4e8d9/651c35?text=DydyShop'"><div class="card-body"><div class="product-meta mb-2">${escapeHTML(p.category)} · ${escapeHTML(p.boutique_name)}</div><h3 class="h5 fw-bold">${escapeHTML(p.name)}</h3><p class="small text-secondary">${escapeHTML(p.description || '')}</p><div class="d-flex justify-content-between align-items-center gap-2"><span class="product-price">${money(p.price_xof)}</span><button class="btn btn-sm btn-dark" onclick="addToCart(${p.id})" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Épuisé' : 'Ajouter'}</button></div><div class="product-meta mt-2">${p.stock} disponible(s)</div></div></article></div>`).join('');
  } catch (e) { target.innerHTML = `<div class="col-12"><div class="empty-state">${escapeHTML(e.message)} Vérifiez que le serveur est lancé.</div></div>`; }
}

function filterByShop(slug) { window.selectedShop = slug; document.getElementById('catalogue').scrollIntoView({ behavior: 'smooth' }); loadProducts(); }
function addToCart(id) {
  const p = products.find(item => Number(item.id) === Number(id));
  if (!p) return;
  const found = cart.find(item => item.product_id === p.id);
  if (found) { if (found.quantity >= p.stock) return alert('Quantité supérieure au stock disponible.'); found.quantity++; }
  else cart.push({ product_id: p.id, name: p.name, price_xof: Number(p.price_xof), quantity: 1, stock: Number(p.stock) });
  saveCart(); renderCart();
}
function saveCart() { localStorage.setItem('dydyshop_cart', JSON.stringify(cart)); updateCartCount(); }
function updateCartCount() { document.getElementById('cartCount').textContent = cart.reduce((n, item) => n + item.quantity, 0); }
function renderCart() {
  const target = document.getElementById('cartItems');
  if (!cart.length) { target.innerHTML = '<div class="empty-state">Votre panier est vide.</div>'; return; }
  const total = cart.reduce((sum, item) => sum + item.price_xof * item.quantity, 0);
  target.innerHTML = cart.map(item => `<div class="d-flex justify-content-between align-items-center gap-3 border-bottom py-3"><div><strong>${escapeHTML(item.name)}</strong><div class="small text-secondary">${money(item.price_xof)} × ${item.quantity}</div></div><div class="d-flex gap-2"><button class="btn btn-sm btn-outline-secondary" onclick="changeQty(${item.product_id},-1)">−</button><button class="btn btn-sm btn-outline-secondary" onclick="changeQty(${item.product_id},1)">+</button><button class="btn btn-sm btn-outline-danger" onclick="removeItem(${item.product_id})">×</button></div></div>`).join('') + `<div class="text-end fs-5 fw-bold mt-3">Total produits : ${money(total)}</div>`;
}
function changeQty(id, delta) { const item = cart.find(i => i.product_id === id); if (!item) return; item.quantity += delta; if (item.quantity <= 0) cart = cart.filter(i => i.product_id !== id); if (item && item.quantity > item.stock) { item.quantity = item.stock; alert('Stock maximum atteint.'); } saveCart(); renderCart(); }
function removeItem(id) { cart = cart.filter(i => i.product_id !== id); saveCart(); renderCart(); }

async function checkout(event) {
  event.preventDefault();
  if (!cart.length) return alert('Votre panier est vide.');
  const form = new FormData(event.currentTarget);
  const body = Object.fromEntries(form.entries());
  body.items = cart.map(item => ({ product_id: item.product_id, quantity: item.quantity }));
  const msg = document.getElementById('checkoutMessage');
  msg.className = 'mt-3 alert alert-info'; msg.textContent = 'Enregistrement de votre commande…';
  try {
    const result = await getJSON('/api/commandes', { method: 'POST', body: JSON.stringify(body) });
    msg.className = 'mt-3 alert alert-success';
    msg.textContent = `Commande n°${result.order_id} enregistrée. Total produits : ${money(result.total_xof)}. Les frais de livraison seront confirmés séparément.`;
    cart = []; saveCart(); renderCart(); event.currentTarget.reset(); await loadProducts();
  } catch (e) { msg.className = 'mt-3 alert alert-danger'; msg.textContent = e.message; }
}
function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function escapeAttr(value) { return escapeHTML(value); }
