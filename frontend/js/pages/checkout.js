import { fetchJson, formatDate, formatMoney, productImagePath } from '../shared/api.js';
import { updateCartCount } from '../shared/cart.js';

const checkoutGrid = document.querySelector('.checkout-grid');
const orderSummary = document.querySelector('.order-summary');
const paymentSummary = document.querySelector('.payment-summary');

let currentCartItems = [];
let currentDeliveryOptions = [];
let checkoutReady = false;

function renderDeliveryOptions(cartItem, deliveryOptions) {
  return deliveryOptions.map((option) => {
    const selected = String(option.id) === String(cartItem.deliveryOptionId);
    return `
      <div class="delivery-option">
        <input
          type="radio"
          ${selected ? 'checked' : ''}
          class="delivery-option-input"
          name="delivery-option-${cartItem.productId}"
          data-product-id="${cartItem.productId}"
          data-delivery-option-id="${option.id}"
        />
        <div>
          <div class="delivery-option-date">${formatDate(option.estimatedDeliveryTimeMs)}</div>
          <div class="delivery-option-price">${option.priceCents === 0 ? 'FREE Shipping' : `${formatMoney(option.priceCents)} - Shipping`}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderCartItems(cartItems, deliveryOptions) {
  if (cartItems.length === 0) {
    orderSummary.innerHTML = '<div class="page-title">Your cart is empty.</div>';
    const placeOrderButton = document.querySelector('.place-order-button');
    if (placeOrderButton) {
      placeOrderButton.disabled = true;
    }
    return;
  }

  orderSummary.innerHTML = cartItems.map((item) => {
    const deliveryOption = deliveryOptions.find((option) => String(option.id) === String(item.deliveryOptionId));
    return `
      <div class="cart-item-container" data-product-id="${item.productId}">
        <div class="delivery-date">Delivery date: ${formatDate(deliveryOption.estimatedDeliveryTimeMs)}</div>

        <div class="cart-item-details-grid">
          <img class="product-image" src="${productImagePath(item.product.image)}" alt="${item.product.name}" />

          <div class="cart-item-details">
            <div class="product-name">${item.product.name}</div>
            <div class="product-price">${formatMoney(item.product.priceCents)}</div>
            <div class="product-quantity">
              <span>Quantity: <span class="quantity-label">${item.quantity}</span></span>
              <span class="update-quantity-link link-primary" role="button" tabindex="0">Update</span>
              <span class="delete-quantity-link link-primary" role="button" tabindex="0">Delete</span>
            </div>
          </div>

          <div class="delivery-options">
            <div class="delivery-options-title">Choose a delivery option:</div>
            ${renderDeliveryOptions(item, deliveryOptions)}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function reloadCheckout() {
  const [cartItems, deliveryOptions, summary] = await Promise.all([
    fetchJson('/cart-items?expand=product'),
    fetchJson('/delivery-options?expand=estimatedDeliveryTime'),
    fetchJson('/payment-summary')
  ]);

  currentCartItems = cartItems;
  currentDeliveryOptions = deliveryOptions;

  renderCartItems(cartItems, deliveryOptions);
  renderPaymentSummary(summary);
  await updateCartCount();

  checkoutReady = true;
}

async function updateCartItem(productId, payload) {
  await fetchJson(`/cart-items/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });

  await reloadCheckout();
}

async function deleteCartItem(productId) {
  await fetchJson(`/cart-items/${productId}`, {
    method: 'DELETE'
  });

  await reloadCheckout();
}

function getCartItem(productId) {
  return currentCartItems.find((item) => String(item.productId) === String(productId));
}

orderSummary.addEventListener('click', async (event) => {
  const updateLink = event.target.closest('.update-quantity-link');
  if (updateLink) {
    const cartItem = getCartItem(updateLink.closest('.cart-item-container')?.dataset.productId);
    if (!cartItem) {
      return;
    }

    const quantityText = window.prompt('Enter a quantity from 1 to 10', String(cartItem.quantity));
    if (quantityText === null) {
      return;
    }

    const quantity = Number(quantityText);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      window.alert('Please enter a whole number between 1 and 10.');
      return;
    }

    try {
      await updateCartItem(cartItem.productId, { quantity });
    } catch (error) {
      console.error(error);
      window.alert('Could not update the item quantity.');
    }
    return;
  }

  const deleteLink = event.target.closest('.delete-quantity-link');
  if (deleteLink) {
    const cartItem = getCartItem(deleteLink.closest('.cart-item-container')?.dataset.productId);
    if (!cartItem) {
      return;
    }

    try {
      await deleteCartItem(cartItem.productId);
    } catch (error) {
      console.error(error);
      window.alert('Could not remove the item from your cart.');
    }
  }
});

orderSummary.addEventListener('change', async (event) => {
  const deliveryInput = event.target.closest('.delivery-option-input');
  if (!deliveryInput) {
    return;
  }

  const productId = deliveryInput.dataset.productId;
  const deliveryOptionId = deliveryInput.dataset.deliveryOptionId;

  try {
    await updateCartItem(productId, { deliveryOptionId });
  } catch (error) {
    console.error(error);
    window.alert('Could not update the delivery option.');
  }
});

paymentSummary.addEventListener('click', async (event) => {
  const placeOrderButton = event.target.closest('.place-order-button');
  if (!placeOrderButton || !checkoutReady) {
    return;
  }

  placeOrderButton.disabled = true;
  placeOrderButton.textContent = 'Placing order...';

  try {
    await fetchJson('/orders', { method: 'POST' });
    await updateCartCount();
    window.location.href = 'orders.html';
  } catch (error) {
    console.error(error);
    placeOrderButton.disabled = false;
    placeOrderButton.textContent = 'Place your order';
    window.alert('Could not place the order.');
  }
});

function renderPaymentSummary(summary) {
  paymentSummary.innerHTML = `
    <div class="payment-summary-title">Payment Summary</div>

    <div class="payment-summary-row">
      <div>Items (${summary.totalItems}):</div>
      <div class="payment-summary-money">${formatMoney(summary.productCostCents)}</div>
    </div>

    <div class="payment-summary-row">
      <div>Shipping &amp; handling:</div>
      <div class="payment-summary-money">${formatMoney(summary.shippingCostCents)}</div>
    </div>

    <div class="payment-summary-row subtotal-row">
      <div>Total before tax:</div>
      <div class="payment-summary-money">${formatMoney(summary.totalCostBeforeTaxCents)}</div>
    </div>

    <div class="payment-summary-row">
      <div>Estimated tax (10%):</div>
      <div class="payment-summary-money">${formatMoney(summary.taxCents)}</div>
    </div>

    <div class="payment-summary-row total-row">
      <div>Order total:</div>
      <div class="payment-summary-money">${formatMoney(summary.totalCostCents)}</div>
    </div>

    <button class="place-order-button button-primary" type="button">Place your order</button>
  `;
}

async function main() {
  await reloadCheckout();
}

main().catch((error) => {
  console.error(error);
  checkoutGrid.innerHTML = '<div class="page-title">Unable to load checkout data from the backend.</div>';
});