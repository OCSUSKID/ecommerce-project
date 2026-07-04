import { fetchJson, formatMoney, formatOrderDate, formatDate, productImagePath } from '../shared/api.js';
import { addToCart, updateCartCount } from '../shared/cart.js';

const ordersGrid = document.querySelector('.orders-grid');

function renderOrders(orders) {
  if (orders.length === 0) {
    ordersGrid.innerHTML = '<div class="page-title">No orders yet.</div>';
    return;
  }

  ordersGrid.innerHTML = orders.map((order) => {
    const productsMarkup = order.products.map((item) => `
      <div class="product-image-container">
        <img src="${productImagePath(item.product.image)}" alt="${item.product.name}" />
      </div>

      <div class="product-details">
        <div class="product-name">${item.product.name}</div>
        <div class="product-delivery-date">Arriving on: ${formatDate(item.estimatedDeliveryTimeMs)}</div>
        <div class="product-quantity">Quantity: ${item.quantity}</div>
        <button class="buy-again-button button-primary" type="button" data-product-id="${item.productId}" data-quantity="${item.quantity}">
          <img class="buy-again-icon" src="images/icons/buy-again.png" alt="" />
          <span class="buy-again-message">Add to Cart</span>
        </button>
      </div>

      <div class="product-actions">
        <a href="tracking.html?orderId=${order.id}&productId=${item.productId}">
          <button class="track-package-button button-secondary" type="button">Track package</button>
        </a>
      </div>
    `).join('');

    return `
      <div class="order-container">
        <div class="order-header">
          <div class="order-header-left-section">
            <div class="order-date">
              <div class="order-header-label">Order Placed:</div>
              <div>${formatOrderDate(order.orderTimeMs)}</div>
            </div>
            <div class="order-total">
              <div class="order-header-label">Total:</div>
              <div>${formatMoney(order.totalCostCents)}</div>
            </div>
          </div>

          <div class="order-header-right-section">
            <div class="order-header-label">Order ID:</div>
            <div>${order.id}</div>
          </div>
        </div>

        <div class="order-details-grid">
          ${productsMarkup}
        </div>
      </div>
    `;
  }).join('');

  ordersGrid.querySelectorAll('.buy-again-button').forEach((button) => {
    button.addEventListener('click', async () => {
      const { productId, quantity } = button.dataset;
      button.disabled = true;
      const originalLabel = button.innerHTML;

      try {
        await addToCart(productId, Number(quantity));
        button.innerHTML = '<img class="buy-again-icon" src="images/icons/buy-again.png" alt="" /><span class="buy-again-message">Added</span>';
      } catch (error) {
        console.error(error);
        button.innerHTML = '<span class="buy-again-message">Try again</span>';
      } finally {
        button.disabled = false;
        if (button.textContent.includes('Try again')) {
          setTimeout(() => {
            button.innerHTML = originalLabel;
          }, 1500);
        }
      }
    });
  });
}

async function main() {
  const orders = await fetchJson('/orders?expand=products');
  renderOrders(orders);
  await updateCartCount();
}

main().catch((error) => {
  console.error(error);
  ordersGrid.innerHTML = '<div class="page-title">Unable to load orders from the backend.</div>';
});