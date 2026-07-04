import { fetchJson, formatDate, formatOrderDate, productImagePath } from '../shared/api.js';
import { updateCartCount } from '../shared/cart.js';

const trackingPage = document.querySelector('.tracking-page');

function pickTrackedProduct(order, productId) {
  if (!order || !Array.isArray(order.products) || order.products.length === 0) {
    return null;
  }

  return order.products.find((item) => String(item.productId) === String(productId)) || order.products[0];
}

async function main() {
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('orderId');
  const productId = params.get('productId');

  const orders = await fetchJson('/orders?expand=products');
  const order = orderId ? orders.find((item) => String(item.id) === String(orderId)) || orders[0] : orders[0];
  const trackedProduct = pickTrackedProduct(order, productId);

  if (!order || !trackedProduct) {
    trackingPage.innerHTML = '<div class="page-title">No tracking details available.</div>';
    return;
  }

  trackingPage.innerHTML = `
    <div class="order-tracking">
      <a class="back-to-orders-link link-primary" href="orders.html">View all orders</a>

      <div class="delivery-date">Arriving on ${formatDate(trackedProduct.estimatedDeliveryTimeMs)}</div>
      <div class="product-info">${trackedProduct.product.name}</div>
      <div class="product-info">Quantity: ${trackedProduct.quantity}</div>
      <img class="product-image" src="${productImagePath(trackedProduct.product.image)}" alt="${trackedProduct.product.name}" />

      <div class="progress-labels-container">
        <div class="progress-label">Preparing</div>
        <div class="progress-label current-status">Shipped</div>
        <div class="progress-label">Delivered</div>
      </div>

      <div class="progress-bar-container">
        <div class="progress-bar"></div>
      </div>

      <div class="order-summary-line">Order placed ${formatOrderDate(order.orderTimeMs)}</div>
    </div>
  `;

  await updateCartCount();
}

main().catch((error) => {
  console.error(error);
  trackingPage.innerHTML = '<div class="page-title">Unable to load tracking data from the backend.</div>';
});