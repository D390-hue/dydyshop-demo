
// ==========================================
// DYDYSHOP - GESTION DU PANIER ET COMMANDES
// ==========================================

const CART_STORAGE_KEY = "dydyshop_cart";
const ORDER_API_URL = "/api/commandes";

let cart = loadCart();
let isSubmitting = false;

// Charger le panier
function loadCart() {
    try {
        const savedCart = JSON.parse(
            localStorage.getItem(CART_STORAGE_KEY) || "[]"
        );

        if (!Array.isArray(savedCart)) return [];

        return savedCart
            .filter(item => item && item.id !== undefined && item.id !== null)
            .map(item => ({
                ...item,
                name: String(item.name || "Produit"),
                price: Number(item.price ?? item.price_xof ?? 0),
                quantity: Math.max(1, parseInt(item.quantity, 10) || 1)
            }))
            .filter(item =>
                Number.isSafeInteger(Number(item.id)) &&
                Number(item.id) > 0 &&
                Number.isFinite(item.price) &&
                item.price >= 0
            );

    } catch (error) {
        console.error("Erreur de lecture du panier :", error);
        return [];
    }
}

// Sauvegarder le panier
function saveCart() {
    localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cart)
    );
}

// Formater les prix
function formatMoney(amount) {
    return new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0
    }).format(amount) + " FCFA";
}

// Sécuriser les textes HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Afficher le nombre d'articles
function updateCartCount() {
    const countElement = document.getElementById("cartCount");

    if (!countElement) return;

    const totalItems = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    countElement.textContent = totalItems;
}

// Afficher le panier
function renderCart() {
    const container = document.getElementById("cartItems");
    const totalElement = document.getElementById("cartTotal");
    const checkoutButton = document.getElementById("checkoutButton");

    if (!container || !totalElement) return;

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <h3 class="h5">Votre panier est vide</h3>
                <p class="text-muted">
                    Parcourez le catalogue et ajoutez les articles qui vous intéressent.
                </p>
                <a href="/#catalogue" class="btn btn-gold">
                    Découvrir le catalogue
                </a>
            </div>
        `;

        totalElement.textContent = formatMoney(0);
        updateCartCount();

        if (checkoutButton) {
            checkoutButton.disabled = true;
        }

        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="d-flex flex-column flex-md-row
                    justify-content-between align-items-md-center
                    gap-3 border-bottom py-3">

            <div class="flex-grow-1">
                <h3 class="h6 mb-1">
                    ${escapeHTML(item.name)}
                </h3>

                <div class="text-muted">
                    ${formatMoney(item.price)} / unité
                </div>
            </div>

            <div class="d-flex align-items-center gap-2 cart-item-actions">

                <button
                    type="button"
                    class="btn btn-outline-secondary btn-sm"
                    data-action="decrease"
                    data-id="${escapeHTML(item.id)}"
                    aria-label="Diminuer la quantité de ${escapeHTML(item.name)}">
                    −
                </button>

                <span class="fw-semibold">
                    ${item.quantity}
                </span>

                <button
                    type="button"
                    class="btn btn-outline-secondary btn-sm"
                    data-action="increase"
                    data-id="${escapeHTML(item.id)}"
                    aria-label="Augmenter la quantité de ${escapeHTML(item.name)}">
                    +
                </button>

                <strong class="ms-2 cart-line-total">
                    ${formatMoney(item.price * item.quantity)}
                </strong>

                <button
                    type="button"
                    class="btn btn-outline-danger btn-sm ms-2 cart-line-remove"
                    data-action="remove"
                    data-id="${escapeHTML(item.id)}"
                    aria-label="Supprimer ${escapeHTML(item.name)} du panier">
                    Supprimer
                </button>

            </div>
        </div>
    `).join("");

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    totalElement.textContent = formatMoney(total);

    updateCartCount();

    if (checkoutButton) {
        checkoutButton.disabled = false;
    }
}

// Modifier la quantité
function changeQuantity(productId, change) {
    const item = cart.find(
        product => String(product.id) === String(productId)
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        cart = cart.filter(
            product => String(product.id) !== String(productId)
        );
    }

    saveCart();
    renderCart();
}

// Supprimer un produit
function removeProduct(productId) {
    cart = cart.filter(
        item => String(item.id) !== String(productId)
    );

    saveCart();
    renderCart();
}

// Gérer les boutons du panier
document.addEventListener("click", function(event) {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const productId = button.dataset.id;
    const action = button.dataset.action;

    if (action === "increase") {
        changeQuantity(productId, 1);
    }

    if (action === "decrease") {
        changeQuantity(productId, -1);
    }

    if (action === "remove") {
        removeProduct(productId);
    }
});

// Vider le panier
document
    .getElementById("clearCartButton")
    ?.addEventListener("click", function() {

        if (cart.length === 0) return;

        if (!window.confirm("Voulez-vous vraiment vider votre panier ?")) return;

        cart = [];

        saveCart();
        renderCart();
    });

// Afficher un message
function showCheckoutMessage(message, type = "info") {
    const messageElement = document.getElementById("checkoutMessage");

    if (!messageElement) return;

    messageElement.innerHTML = `
        <div class="alert alert-${type}" role="alert">
            ${escapeHTML(message)}
        </div>
    `;
}

// Envoyer la commande au backend
document
    .getElementById("checkoutForm")
    ?.addEventListener("submit", async function(event) {

        event.preventDefault();

        if (isSubmitting) return;

        if (cart.length === 0) {
            showCheckoutMessage("Ton panier est vide.", "warning");
            return;
        }

        const form = event.currentTarget;
        const checkoutButton = document.getElementById("checkoutButton");

        // Récupérer les coordonnées du client
        const orderData = {
            customer_name: document.getElementById("customerName").value.trim(),
            customer_email: document.getElementById("customerEmail").value.trim(),
            customer_phone: document.getElementById("customerPhone").value.trim(),
            country: document.getElementById("deliveryCountry").value.trim(),
            city: document.getElementById("deliveryCity").value.trim(),
            address: document.getElementById("deliveryAddress").value.trim(),
            delivery_notes: document.getElementById("deliveryNotes").value.trim(),

            // Le backend attend product_id et quantity
            items: cart.map(item => ({
                product_id: Number(item.id),
                quantity: Number(item.quantity)
            }))
        };

        if (!form.reportValidity()) return;

        if (orderData.items.some(item =>
            !Number.isSafeInteger(item.product_id) ||
            item.product_id <= 0 ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity <= 0
        )) {
            showCheckoutMessage(
                "Un produit ou une quantité est invalide.",
                "danger"
            );
            return;
        }

        isSubmitting = true;

        if (checkoutButton) {
            checkoutButton.disabled = true;
            checkoutButton.textContent = "Enregistrement en cours...";
        }

        try {
            const response = await fetch(ORDER_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify(orderData)
            });

           const responseText = await response.text();

let result = {};

try {
    result = responseText ? JSON.parse(responseText) : {};
} catch {
    console.error("Réponse non JSON du serveur :", responseText);
}

if (!response.ok) {
    console.error("Erreur API :", response.status, result);

    const requestError = new Error(
        result.error ||
        result.message ||
        `Erreur du serveur (${response.status}).`
    );
    requestError.status = response.status;
    throw requestError;
}

            // Supprimer le panier après confirmation du backend
            cart = [];
            saveCart();
            renderCart();

            form.reset();

            showCheckoutMessage(
                `Commande n°${result.order_id} enregistrée avec succès. ` +
                `Total : ${formatMoney(result.total_xof)}. ` +
                (result.message || ""),
                "success"
            );

        } catch (error) {
            console.error("Erreur de commande :", error);

            const message = error.status
                ? error.message
                : "Impossible de joindre le serveur. Vérifiez que l’application et MySQL sont démarrés. Votre panier a été conservé.";
            const type = error.status && error.status < 500 ? "warning" : "danger";

            showCheckoutMessage(
                message,
                type
            );

        } finally {
            isSubmitting = false;

            if (checkoutButton) {
                checkoutButton.disabled = cart.length === 0;
                checkoutButton.textContent = "Confirmer ma commande";
            }
        }
    });

// Initialisation
renderCart();

fetch('/api/config')
    .then(response => response.ok ? response.json() : { demo: false })
    .then(config => {
        if (!config.demo) return;
        const notice = document.getElementById('demoModeNotice');
        const form = document.getElementById('checkoutForm');
        const button = document.getElementById('checkoutButton');
        if (notice) notice.hidden = false;
        if (form) form.querySelectorAll('input, textarea, select, button').forEach(control => {
            control.disabled = true;
        });
        if (button) button.textContent = 'Commande désactivée sur la démo';
    })
    .catch(() => {});
