import { products } from '../data/products.js';

const gridElement = document.querySelector('[data-products-grid]');
const searchBarElement = document.querySelector('.search-bar');
const searchButtonElement = document.querySelector('.search-button');
const cartQuantityElement = document.querySelector('.cart-quantity');
const resultsCountElement = document.querySelector('[data-results-count]');
const clearSearchButtonElement = document.querySelector('[data-clear-search]');

const cartStorageKey = 'ecommerce-cart';
const addedMessageTimers = new Map();
let activeSearchTerm = '';

function formatCurrency(priceCents) {
  return `$${(priceCents / 100).toFixed(2)}`;
}

function getRatingImage(stars) {
  return `images/ratings/rating-${Math.round(stars * 10)}.png`;
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(cartStorageKey)) ?? {};
  } catch {
    return {};
  }
}

function saveCart(cart) {
  localStorage.setItem(cartStorageKey, JSON.stringify(cart));
}

function getCartQuantity() {
  const cart = getCart();
  return Object.values(cart).reduce((total, quantity) => total + quantity, 0);
}

function updateCartQuantity() {
  cartQuantityElement.textContent = String(getCartQuantity());
}

function showAddedMessage(productId) {
  const addedMessageElement = gridElement.querySelector(`[data-added-message="${productId}"]`);
  if (!addedMessageElement) {
    return;
  }

  addedMessageElement.classList.add('is-visible');

  const previousTimer = addedMessageTimers.get(productId);
  if (previousTimer) {
    clearTimeout(previousTimer);
  }

  const timerId = window.setTimeout(() => {
    addedMessageElement.classList.remove('is-visible');
    addedMessageTimers.delete(productId);
  }, 1800);

  addedMessageTimers.set(productId, timerId);
}

function addToCart(productId, quantity) {
  const cart = getCart();
  cart[productId] = (cart[productId] ?? 0) + quantity;
  saveCart(cart);
  updateCartQuantity();
  showAddedMessage(productId);
}

function createProductCard(product) {
  const cardElement = document.createElement('article');
  cardElement.className = 'product-container';
  cardElement.dataset.productName = product.name.toLowerCase();
  cardElement.dataset.keywords = product.keywords.join(' ');

  const imageContainer = document.createElement('div');
  imageContainer.className = 'product-image-container';

  const imageElement = document.createElement('img');
  imageElement.className = 'product-image';
  imageElement.src = product.image;
  imageElement.alt = product.name;
  imageContainer.append(imageElement);

  const nameElement = document.createElement('div');
  nameElement.className = 'product-name limit-text-to-2-lines';
  nameElement.textContent = product.name;

  const ratingContainer = document.createElement('div');
  ratingContainer.className = 'product-rating-container';

  const starsElement = document.createElement('img');
  starsElement.className = 'product-rating-stars';
  starsElement.src = getRatingImage(product.rating.stars);
  starsElement.alt = `${product.rating.stars} star rating`;

  const ratingCountElement = document.createElement('div');
  ratingCountElement.className = 'product-rating-count link-primary';
  ratingCountElement.textContent = product.rating.count.toLocaleString();

  ratingContainer.append(starsElement, ratingCountElement);

  const priceElement = document.createElement('div');
  priceElement.className = 'product-price';
  priceElement.textContent = formatCurrency(product.priceCents);

  const quantityContainer = document.createElement('div');
  quantityContainer.className = 'product-quantity-container';

  const selectElement = document.createElement('select');
  selectElement.setAttribute('aria-label', `Select quantity for ${product.name}`);

  for (let quantity = 1; quantity <= 10; quantity += 1) {
    const optionElement = document.createElement('option');
    optionElement.value = String(quantity);
    optionElement.textContent = String(quantity);
    if (quantity === 1) {
      optionElement.selected = true;
    }
    selectElement.append(optionElement);
  }

  quantityContainer.append(selectElement);

  const spacerElement = document.createElement('div');
  spacerElement.className = 'product-spacer';

  const addedMessageElement = document.createElement('div');
  addedMessageElement.className = 'added-to-cart';
  addedMessageElement.dataset.addedMessage = product.id;
  addedMessageElement.innerHTML = '<img src="images/icons/checkmark.png" alt="" />Added';

  const buttonElement = document.createElement('button');
  buttonElement.className = 'add-to-cart-button button-primary';
  buttonElement.type = 'button';
  buttonElement.textContent = 'Add to Cart';
  buttonElement.addEventListener('click', () => {
    addToCart(product.id, Number(selectElement.value));
  });

  cardElement.append(
    imageContainer,
    nameElement,
    ratingContainer,
    priceElement,
    quantityContainer,
    spacerElement,
    addedMessageElement,
    buttonElement
  );

  return cardElement;
}

function renderProducts(list) {
  gridElement.innerHTML = '';

  if (list.length === 0) {
    const emptyStateElement = document.createElement('div');
    emptyStateElement.className = 'empty-state';
    emptyStateElement.textContent = 'No products matched your search.';
    gridElement.append(emptyStateElement);
    resultsCountElement.textContent = 'No matching products';
    return;
  }

  const fragment = document.createDocumentFragment();
  list.forEach((product) => {
    fragment.append(createProductCard(product));
  });
  gridElement.append(fragment);
  resultsCountElement.textContent = activeSearchTerm
    ? `Showing ${list.length} result${list.length === 1 ? '' : 's'} for "${activeSearchTerm}"`
    : `Showing all ${list.length} products`;
}

function filterProducts() {
  const searchTerm = searchBarElement.value.trim().toLowerCase();
  activeSearchTerm = searchTerm;

  if (!searchTerm) {
    renderProducts(products);
    return;
  }

  const filteredProducts = products.filter((product) => {
    const haystack = `${product.name} ${product.keywords.join(' ')}`.toLowerCase();
    return haystack.includes(searchTerm);
  });

  renderProducts(filteredProducts);
}

searchButtonElement.addEventListener('click', filterProducts);
searchBarElement.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    filterProducts();
  }
});

clearSearchButtonElement.addEventListener('click', () => {
  searchBarElement.value = '';
  activeSearchTerm = '';
  renderProducts(products);
  searchBarElement.focus();
});

searchBarElement.addEventListener('input', filterProducts);

renderProducts(products);
updateCartQuantity();
