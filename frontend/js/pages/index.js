import { fetchJson, formatMoney, productImagePath, ratingImagePath } from '../shared/api.js';
import { addToCart, updateCartCount } from '../shared/cart.js';

const productsGrid = document.querySelector('.products-grid');
const searchBar = document.querySelector('.search-bar');
const searchButton = document.querySelector('.search-button');

let allProducts = [];

function renderProducts(products) {
  productsGrid.innerHTML = products.map((product) => {
    const stars = Number(product.rating?.stars || 0);
    const count = Number(product.rating?.count || 0);

    return `
      <div class="product-container" data-product-id="${product.id}">
        <div class="product-image-container">
          <img class="product-image" src="${productImagePath(product.image)}" alt="${product.name}" />
        </div>
        <div class="product-name limit-text-to-2-lines">${product.name}</div>
        <div class="product-rating-container">
          <img class="product-rating-stars" src="${ratingImagePath(stars)}" alt="${stars} star rating" />
          <div class="product-rating-count link-primary">${count.toLocaleString('en-US')}</div>
        </div>
        <div class="product-price">${formatMoney(product.priceCents)}</div>
        <div class="product-quantity-container">
          <select aria-label="Select quantity for ${product.name}">
            ${Array.from({ length: 10 }, (_, index) => `<option value="${index + 1}">${index + 1}</option>`).join('')}
          </select>
        </div>
        <div class="product-spacer"></div>
        <div class="added-to-cart" aria-live="polite"><img src="images/icons/checkmark.png" alt="" />Added</div>
        <button class="add-to-cart-button button-primary" type="button">Add to Cart</button>
      </div>
    `;
  }).join('');

  productsGrid.querySelectorAll('.product-container').forEach((container) => {
    const productId = container.dataset.productId;
    const quantitySelect = container.querySelector('select');
    const button = container.querySelector('.add-to-cart-button');
    const addedMessage = container.querySelector('.added-to-cart');

    button.addEventListener('click', async () => {
      button.disabled = true;
      const originalText = button.textContent;
      button.textContent = 'Adding...';

      try {
        await addToCart(productId, Number(quantitySelect.value));
        addedMessage.style.opacity = '1';
        window.setTimeout(() => {
          addedMessage.style.opacity = '';
        }, 1500);
      } catch (error) {
        console.error(error);
        button.textContent = 'Try again';
      } finally {
        button.disabled = false;
        if (button.textContent !== 'Try again') {
          button.textContent = originalText;
        }
      }
    });
  });
}

function filterProducts() {
  const searchTerm = searchBar.value.trim().toLowerCase();

  if (!searchTerm) {
    renderProducts(allProducts);
    return;
  }

  const filteredProducts = allProducts.filter((product) => {
    const nameMatch = product.name.toLowerCase().includes(searchTerm);
    const keywordMatch = product.keywords?.some((keyword) => keyword.toLowerCase().includes(searchTerm));
    return nameMatch || keywordMatch;
  });

  renderProducts(filteredProducts);
}

async function main() {
  allProducts = await fetchJson('/products');
  renderProducts(allProducts);
  await updateCartCount();
}

searchBar.addEventListener('input', filterProducts);
searchButton.addEventListener('click', filterProducts);

main().catch((error) => {
  console.error(error);
  productsGrid.innerHTML = '<p class="page-title">Unable to load products from the backend.</p>';
});