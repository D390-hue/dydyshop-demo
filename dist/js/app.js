
"use strict";

/* =========================================
   CONFIGURATION DYDYSHOP
========================================= */

const API_BASE = window.location.origin;
const LOGO_URL = "/images/DydyShop_logo.png";
const CART_STORAGE_KEY = "dydyshop_cart";

let products = [];
let cart = loadCart();
let revealObserver = null;

function revealElements(root, selector) {
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
  }

  root.querySelectorAll(selector).forEach(element => {
    element.classList.add('reveal-on-scroll');
    revealObserver.observe(element);
  });
}

/* =========================================
   OUTILS
========================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeImageURL(value) {
  if (!value || typeof value !== "string") return "";

  const url = value.trim();

  if (
    url.startsWith("/") &&
    !url.startsWith("//") &&
    !url.includes("..")
  ) {
    return url;
  }

  try {
    const parsed = new URL(url, window.location.origin);

    if (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:"
    ) {
      return parsed.href;
    }
  } catch (error) {
    console.warn("URL d'image invalide :", value);
  }

  return "";
}

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(`Erreur HTTP ${response.status}`);
  }

  return response.json();
}

function formatPrice(amount) {
  return Number(amount).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }) + " FCFA";
}
/* =========================================
   RÉCUPÉRATION DES PRODUITS
========================================= */

function getProductList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.produits)) return data.produits;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

function getProductId(product) {
  return String(
    product.id ??
    product.id_produit ??
    product.produit_id ??
    ""
  );
}

function getProductName(product) {
  return (
    product.nom ||
    product.name ||
    product.libelle ||
    "Pagne africain"
  );
}


function getProductPrice(product) {
  const value =
    product.price_xof ??
    product.prix ??
    product.price ??
    product.prix_vente ??
    product.prix_unitaire;

  if (value === null || value === undefined || value === "") {
    return null;
  }

  const price = Number(value);

  return Number.isFinite(price) && price >= 0
    ? price
    : null;
}


/* =========================================
   PHOTO DU PRODUIT AVEC LOGO
========================================= */

function renderProductImage(product) {
  const image =
    safeImageURL(product.image_url) ||
    safeImageURL(product.image) ||
    safeImageURL(product.photo);

  const name = escapeHTML(getProductName(product));

  return `
    <div class="product-image-wrapper">

      ${
        image
          ? `
            <img
              src="${escapeHTML(image)}"
              class="product-image"
              alt="${name}"
              loading="lazy"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            >

            <div
              class="product-image-fallback"
              style="display:none"
            >
              Photo à ajouter
            </div>
          `
          : `
            <div class="product-image-fallback">
              Photo à ajouter
            </div>
          `
      }

      <img
        src="${LOGO_URL}"
        class="product-watermark"
        alt=""
        aria-hidden="true"
        loading="lazy"
        onerror="this.style.display='none'"
      >

    </div>
  `;
}

/* =========================================
   CARTE PRODUIT
========================================= */


function renderProductCard(product, index) {
  const name = escapeHTML(getProductName(product));
  const price = getProductPrice(product);
  const isPagne = String(product.category || product.categorie || product.type || "").toLowerCase() === "pagne";
  const rawDescription = String(product.description || "");
  const consistentDescription = isPagne
    ? rawDescription.replace(
        /Contactez-nous pour confirmer le prix, la disponibilité et les modalités de livraison\./i,
        "Prix et métrage affichés sur la fiche. Livraison confirmée selon votre destination."
      )
    : rawDescription;
  const description = escapeHTML(consistentDescription);

  const boutique = escapeHTML(
  product.boutique_name ||
  product.boutique_nom ||
  product.nom_boutique ||
  product.boutique ||
  ""
);

  const stock = product.stock ?? product.quantite_stock;
  const category = escapeHTML(product.category || product.categorie || product.type || "");
  const stockValue = stock === undefined || stock === null || stock === "" ? null : Number(stock);
  const hasStockValue = Number.isFinite(stockValue);
  const isOutOfStock = hasStockValue && stockValue <= 0;
  const priceNeedsConfirmation = price === null || price <= 0;
  const isUnavailable = isOutOfStock || priceNeedsConfirmation;

  return `
    <div class="col-12 col-sm-6 col-lg-4">
      <article class="card product-card h-100">

        ${renderProductImage(product)}

        <div class="card-body d-flex flex-column">

          <h5 class="card-title">${name}</h5>

          ${category ? `<span class="product-category">${category}</span>` : ""}

          ${description ? `<p class="card-text">${description}</p>` : ""}

          ${boutique ? `<p class="small text-muted">Boutique : ${boutique}</p>` : ""}

          ${hasStockValue
            ? `<p class="product-stock ${isOutOfStock ? "product-stock-empty" : "product-stock-available"}" aria-label="${isPagne ? `Métrage restant : ${stockValue} mètres` : (isOutOfStock ? "Indisponible" : "Disponible")}">
                <span class="product-stock-dot" aria-hidden="true"></span>
                ${isPagne
                  ? (isOutOfStock ? "Épuisé · 0 m restant" : `${stockValue} m disponibles`)
                  : (isOutOfStock ? "Indisponible" : "Disponible")}
              </p>`
            : ""}

          <p class="product-price fw-bold mt-auto">
            <span class="product-price-label">${isPagne ? "Prix unique" : "Prix"}</span>
            ${priceNeedsConfirmation
              ? "Prix à confirmer"
              : `<span class="product-price-value" data-price-xof="${price}">${formatPrice(price)}</span>`}
          </p>

          <button
            type="button"
            class="btn btn-success add-to-cart"
            data-product-index="${index}"
            ${isUnavailable ? "disabled" : ""}
          >
            ${isUnavailable ? "Disponibilité à confirmer" : "Ajouter au panier"}
          </button>

        </div>
      </article>
    </div>
  `;
}


/* =========================================
   CHARGEMENT DES PRODUITS
========================================= */

async function loadProducts() {
  const container = document.getElementById("products");

  if (!container) return;

  container.innerHTML = `
    <div class="col-12 text-center py-4">
      Chargement des produits...
    </div>
  `;

  try {
    const data = await fetchJSON(
      `${API_BASE}/api/produits`
    );

    products = getProductList(data);

    container.setAttribute("aria-busy", "false");

    if (products.length === 0) {
      container.innerHTML = `
        <div class="col-12 text-center py-4">
          Aucun produit disponible.
        </div>
      `;
      return;
    }

    displayProducts(products);

  } catch (error) {
    console.error("Erreur produits :", error);

    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-danger">
          Le catalogue ne peut pas être chargé pour le moment.
          Veuillez réessayer dans quelques instants.
        </div>
      </div>
    `;
  }
}


function displayProducts(list) {
  const container = document.getElementById("products");

  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center py-4">
        Aucun produit correspondant à votre recherche.
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(product => {
    const index = products.indexOf(product);
    return renderProductCard(product, index);
  }).join("");

  revealElements(container, ".product-card");
  window.DydyCurrency?.updatePrices();
}


/* =========================================
   RECHERCHE ET FILTRES
========================================= */

function filterProducts() {
  const search = (
    document.getElementById("searchInput")?.value || ""
  ).trim().toLowerCase();

  const category = (
    document.getElementById("categoryInput")?.value || ""
  ).trim().toLowerCase();

  const filtered = products.filter(product => {
    const name = getProductName(product).toLowerCase();

    const description = String(
      product.description || ""
    ).toLowerCase();

    const productCategory = String(
      product.categorie ||
      product.category ||
      product.type ||
      ""
    ).toLowerCase();

    const matchesSearch =
      name.includes(search) ||
      description.includes(search);

    const matchesCategory =
      !category ||
      productCategory.includes(category);

    return matchesSearch && matchesCategory;
  });

  displayProducts(filtered);
}

/* =========================================
   BOUTIQUES
========================================= */

async function loadShops() {
  const container = document.getElementById("shops");

  if (!container) return;

  try {
    const data = await fetchJSON(
      `${API_BASE}/api/boutiques`
    );

    const shops = Array.isArray(data)
      ? data
      : data.boutiques || data.data || [];

    if (shops.length === 0) {
      container.innerHTML = `
        <div class="col-12">
          <p>Aucune boutique disponible.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = shops.map(shop => {
      const name = escapeHTML(
        shop.nom || shop.name || "Boutique"
      );

      const description = escapeHTML(
        shop.description || ""
      );

      return `
        <div class="col-12 col-md-6 col-lg-4">
          <div class="card h-100">
            <div class="card-body">
              <h5>${name}</h5>
              <p>${description}</p>
            </div>
          </div>
        </div>
      `;
    }).join("");
    revealElements(container, ".card");

  } catch (error) {
    console.error("Erreur boutiques :", error);

    container.innerHTML = `
      <div class="col-12">
        <p>Les boutiques ne peuvent pas être chargées pour le moment.</p>
      </div>
    `;
  }
}

/* =========================================
   SAUVEGARDE DU PANIER
========================================= */

function loadCart() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(CART_STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved.filter(item =>
      item &&
      item.id !== undefined &&
      typeof item.name === "string" &&
      Number.isFinite(Number(item.price)) &&
      Number(item.price) >= 0 &&
      Number.isInteger(Number(item.quantity)) &&
      Number(item.quantity) > 0
    ).map(item => ({
      id: String(item.id),
      name: item.name,
      price: Number(item.price),
      quantity: Number(item.quantity)
    }));

  } catch (error) {
    console.warn("Erreur de lecture du panier :", error);
    return [];
  }
}

function saveCart() {
  localStorage.setItem(
    CART_STORAGE_KEY,
    JSON.stringify(cart)
  );
}

/* =========================================
   AJOUTER AU PANIER
========================================= */


function addProductToCart(index) {
  const product = products[Number(index)];

  if (!product) {
    alert("Produit introuvable.");
    return false;
  }

  const price = getProductPrice(product);

  if (price === null) {
    alert("Le prix de ce produit est introuvable.");
    return false;
  }

  const id = getProductId(product) || String(index);
  const name = getProductName(product);

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id,
      name,
      price,
      quantity: 1
    });
  }

  saveCart();
  renderCart();
  return true;
}


/* =========================================
   MODIFIER LA QUANTITÉ
========================================= */

function changeCartQuantity(productId, change) {
  const item = cart.find(
    product => product.id === String(productId)
  );

  if (!item) return;

  item.quantity += change;

  if (item.quantity <= 0) {
    removeFromCart(productId);
    return;
  }

  saveCart();
  renderCart();
}

/* =========================================
   SUPPRIMER UN PRODUIT
========================================= */

function removeFromCart(productId) {
  cart = cart.filter(
    item => item.id !== String(productId)
  );

  saveCart();
  renderCart();
}

/* =========================================
   VIDER LE PANIER
========================================= */

function clearCart() {
  if (cart.length === 0) return;

  const confirmed = confirm(
    "Voulez-vous vraiment vider votre panier ?"
  );

  if (!confirmed) return;

  cart = [];

  saveCart();
  renderCart();
}

/* =========================================
   CALCUL DU TOTAL
========================================= */

function calculateCartTotal() {
  return cart.reduce(
    (total, item) =>
      total + item.price * item.quantity,
    0
  );
}

function calculateCartCount() {
  return cart.reduce(
    (total, item) =>
      total + item.quantity,
    0
  );
}

/* =========================================
   AFFICHAGE DU PANIER
========================================= */

function renderCart() {
  const itemsContainer =
    document.getElementById("cartItems");

  const totalContainer =
    document.getElementById("cartTotal");

  const countContainer =
    document.getElementById("cartCount");

  const count = calculateCartCount();
  const total = calculateCartTotal();

  if (countContainer) {
    countContainer.textContent = count;
  }

  if (totalContainer) {
    totalContainer.textContent = formatPrice(total);
    totalContainer.dataset.priceXof = String(total);
  }

  window.DydyCurrency?.updatePrices();

  if (!itemsContainer) return;

  if (cart.length === 0) {
    itemsContainer.innerHTML = `
      <div class="text-center py-4">
        <p class="text-muted mb-0">
          Votre panier est vide.
        </p>
      </div>
    `;

    return;
  }

  itemsContainer.innerHTML = cart.map(item => `
    <div class="border rounded p-3 mb-3">

      <div class="d-flex justify-content-between gap-3">

        <div>
          <h6 class="mb-1">
            ${escapeHTML(item.name)}
          </h6>

          <small class="text-muted">
            <span data-price-xof="${item.price}">${formatPrice(item.price)}</span> / unité
          </small>
        </div>

        <strong data-price-xof="${item.price * item.quantity}">
          ${formatPrice(item.price * item.quantity)}
        </strong>

      </div>

      <div class="d-flex align-items-center gap-2 mt-3">

        <button
          type="button"
          class="btn btn-sm btn-outline-secondary quantity-minus"
          data-id="${escapeHTML(item.id)}"
          aria-label="Diminuer la quantité"
        >
          −
        </button>

        <span>
          ${item.quantity}
        </span>

        <button
          type="button"
          class="btn btn-sm btn-outline-secondary quantity-plus"
          data-id="${escapeHTML(item.id)}"
          aria-label="Augmenter la quantité"
        >
          +
        </button>

        <button
          type="button"
          class="btn btn-sm btn-outline-danger ms-auto remove-cart-item"
          data-id="${escapeHTML(item.id)}"
          aria-label="Supprimer ${escapeHTML(item.name)} du panier"
        >
          Supprimer
        </button>

      </div>
    </div>
  `).join("");

  window.DydyCurrency?.updatePrices();
}

/* =========================================
   OUVERTURE DE LA MODALE PANIER
========================================= */

function openCart() {
  const modalElement =
    document.getElementById("cartModal");

  if (!modalElement) return;

  renderCart();

  if (window.bootstrap?.Modal) {
    const modal = bootstrap.Modal.getOrCreateInstance(
      modalElement
    );

    modal.show();
  } else {
    console.error("Bootstrap Modal n'est pas chargé.");
  }
}

/* =========================================
   ÉVÉNEMENTS DU SITE
========================================= */

function initializeEvents() {

  // Ajouter un produit
 
document.addEventListener("click", event => {
  const button = event.target.closest(".add-to-cart");

  if (!button) return;

  if (!addProductToCart(button.dataset.productIndex)) return;

  const originalLabel = button.dataset.originalLabel || button.textContent.trim();
  button.dataset.originalLabel = originalLabel;
  button.textContent = "Ajouté ✓";
  button.classList.remove("is-added");
  void button.offsetWidth;
  button.classList.add("is-added");
  window.setTimeout(() => {
    if (!button.isConnected) return;
    button.textContent = originalLabel;
    button.classList.remove("is-added");
  }, 1000);

  const cartCount = document.getElementById("cartCount");
  if (cartCount) {
    cartCount.classList.remove("cart-count-bump");
    void cartCount.offsetWidth;
    cartCount.classList.add("cart-count-bump");
    window.setTimeout(() => cartCount.classList.remove("cart-count-bump"), 650);
  }
});


  // Diminuer la quantité
  document.addEventListener("click", event => {
    const button = event.target.closest(".quantity-minus");

    if (!button) return;

    changeCartQuantity(button.dataset.id, -1);
  });

  // Augmenter la quantité
  document.addEventListener("click", event => {
    const button = event.target.closest(".quantity-plus");

    if (!button) return;

    changeCartQuantity(button.dataset.id, 1);
  });

  // Supprimer un article
  document.addEventListener("click", event => {
    const button = event.target.closest(".remove-cart-item");

    if (!button) return;

    removeFromCart(button.dataset.id);
  });

  // Recherche
  document
    .getElementById("searchButton")
    ?.addEventListener("click", filterProducts);

  document
    .getElementById("catalogueSearchForm")
    ?.addEventListener("submit", event => {
      event.preventDefault();
      filterProducts();
    });

  document
    .getElementById("searchInput")
    ?.addEventListener("input", filterProducts);

  document
    .getElementById("categoryInput")
    ?.addEventListener("change", filterProducts);

  // Année dans le pied de page
  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

}

/* =========================================
   INITIALISATION GÉNÉRALE
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  fetchJSON(`${API_BASE}/api/config`)
    .then(config => {
      const banner = document.getElementById("demoModeBanner");
      if (config.demo && banner) banner.hidden = false;
    })
    .catch(() => {});

  revealElements(document, ".section-heading, #catalogueSearchForm, .brand-values p");
  initializeEvents();

  renderCart();

  loadProducts();

  loadShops();
});
