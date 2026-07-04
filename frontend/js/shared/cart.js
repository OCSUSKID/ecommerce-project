import { fetchJson } from './api.js';

export async function getCartCount() {
  const cartItems = await fetchJson('/cart-items');
  return cartItems.reduce((count, item) => count + item.quantity, 0);
}

export async function updateCartCount() {
  const count = await getCartCount();
  document.querySelectorAll('.cart-quantity').forEach((element) => {
    element.textContent = String(count);
  });

  const checkoutItemsLink = document.querySelector('.return-to-home-link');
  if (checkoutItemsLink) {
    checkoutItemsLink.textContent = `${count} item${count === 1 ? '' : 's'}`;
  }

  return count;
}

export async function addToCart(productId, quantity = 1) {
  await fetchJson('/cart-items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity })
  });

  await updateCartCount();
}