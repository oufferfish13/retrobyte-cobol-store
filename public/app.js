let catalog = [];
let cart = [];

async function loadProducts() {
  const res = await fetch('/api/products');
  catalog = await res.json();
  renderCatalog();
}

function renderCatalog() {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = catalog.map(p => `
    <div class="product-card">
      <div>
        <span class="category">${p.category}</span>
        <h3>${p.name}</h3>
        <div class="price">$${p.price.toFixed(2)}</div>
        <div class="stock">Available: <strong>${p.stock}</strong> units</div>
      </div>
      <div class="actions">
        <input type="number" id="qty-${p.id}" value="1" min="1" max="${p.stock}" ${p.stock === 0 ? 'disabled' : ''} />
        <button class="btn-add" onclick="addToCart('${p.id}')" ${p.stock === 0 ? 'disabled' : ''}>
          ${p.stock === 0 ? 'Out of Stock' : 'Add'}
        </button>
      </div>
    </div>
  `).join('');
}

function addToCart(productId) {
  const product = catalog.find(p => p.id === productId);
  const qtyInput = document.getElementById(`qty-${productId}`);
  const qty = parseInt(qtyInput.value, 10);

  if (isNaN(qty) || qty <= 0) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, quantity: qty });
  }

  document.getElementById('receipt-box').classList.add('hidden');
  document.getElementById('error-box').classList.add('hidden');
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (cart.length === 0) {
    container.innerHTML = '<p class="empty-msg">Your cart is empty.</p>';
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${item.name}</strong><br/>
        <small>$${item.price.toFixed(2)} × ${item.quantity}</small>
      </div>
      <button class="btn-remove" onclick="removeFromCart('${item.id}')">Remove</button>
    </div>
  `).join('');
}

document.getElementById('checkout-btn').addEventListener('click', async () => {
  const errorBox = document.getElementById('error-box');
  const receiptBox = document.getElementById('receipt-box');
  errorBox.classList.add('hidden');
  receiptBox.classList.add('hidden');

  const response = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cart: cart.map(c => ({ id: c.id, quantity: c.quantity })) })
  });

  const data = await response.json();

  if (!response.ok || data.status === 'ERROR') {
    errorBox.textContent = `COBOL Validation Error: ${data.message}`;
    errorBox.classList.remove('hidden');
    return;
  }

  document.getElementById('res-subtotal').textContent = `$${data.subtotal.toFixed(2)}`;
  document.getElementById('res-discount').textContent = `-$${data.discount.toFixed(2)}`;
  document.getElementById('res-tax').textContent = `$${data.tax.toFixed(2)}`;
  document.getElementById('res-total').textContent = `$${data.total.toFixed(2)}`;
  document.getElementById('raw-cobol').textContent = data.rawCobolOutput;
  receiptBox.classList.remove('hidden');

  cart = [];
  renderCart();
  await loadProducts();
});

loadProducts();
