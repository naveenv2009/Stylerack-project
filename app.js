/**
 * StyleRack — Online Clothing Showcase
 * Uses JavaScript arrays and DOM manipulation to manage the shopping cart
 * and compute real-time cost totals as garments are added or updated.
 */

const FREE_SHIPPING_THRESHOLD = 250;
const STANDARD_SHIPPING_COST = 12;

// Shopping cart array storing selected garment objects
let cart = [];

// Active filter & sort state
const uiState = {
  category: 'all',
  searchQuery: '',
  sortBy: 'featured',
  modalItemId: null,
};

// DOM References
const collectionGrid = document.getElementById('collection-grid');
const garmentCards = Array.from(document.querySelectorAll('.garment-card'));
const visibleCountEl = document.getElementById('visible-count');
const noResultsEl = document.getElementById('no-results');

const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const filterPills = Array.from(document.querySelectorAll('.filter-pill'));
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

const headerCartBtn = document.getElementById('header-cart-btn');
const headerCartCountEl = document.getElementById('header-cart-count');
const headerCartTotalEl = document.getElementById('header-cart-total');
const heroLiveTotalEl = document.getElementById('hero-live-total');

const cartPanel = document.getElementById('cart-panel');
const cartBackdrop = document.getElementById('cart-backdrop');
const closeCartBtn = document.getElementById('close-cart-btn');
const clearCartBtn = document.getElementById('clear-cart-btn');

const cartCountBadgeEl = document.getElementById('cart-count-badge');
const cartEmptyEl = document.getElementById('cart-empty');
const cartItemsListEl = document.getElementById('cart-items');

const shippingTextEl = document.getElementById('shipping-progress-text');
const shippingFillEl = document.getElementById('shipping-progress-fill');

const summaryItemsCountEl = document.getElementById('summary-items-count');
const summarySubtotalEl = document.getElementById('summary-subtotal');
const summaryShippingEl = document.getElementById('summary-shipping');
const summaryTotalEl = document.getElementById('summary-total');
const checkoutBtn = document.getElementById('checkout-btn');

// Quick View Modal References
const quickViewModal = document.getElementById('quick-view-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalImageEl = document.getElementById('modal-image');
const modalCategoryEl = document.getElementById('modal-category');
const modalTitleEl = document.getElementById('modal-title');
const modalPriceEl = document.getElementById('modal-price');
const modalDescEl = document.getElementById('modal-desc');
const modalFabricEl = document.getElementById('modal-fabric');
const modalSkuEl = document.getElementById('modal-sku');
const modalSizeSelector = document.getElementById('modal-size-selector');
const modalAddBtn = document.getElementById('modal-add-btn');

// Checkout Modal References
const checkoutModal = document.getElementById('checkout-modal');
const checkoutModalSummaryEl = document.getElementById('checkout-modal-summary');
const checkoutDoneBtn = document.getElementById('checkout-done-btn');
const toastRegionEl = document.getElementById('toast-region');

// Build catalog lookup array from DOM <figure> elements
const catalog = garmentCards.map((card, index) => ({
  id: card.dataset.id,
  name: card.dataset.name,
  category: card.dataset.category,
  price: Number(card.dataset.price),
  fabric: card.dataset.fabric,
  image: card.dataset.image,
  desc: card.querySelector('.garment-desc')?.textContent.trim() || '',
  featuredOrder: index,
  element: card,
}));

function formatCurrency(amount) {
  return `$${amount.toFixed(2)}`;
}

function getSelectedSizeForCard(card) {
  const activeBtn = card.querySelector('.size-btn.active');
  return activeBtn ? activeBtn.dataset.size : 'M';
}

function calculateCartTotals() {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping =
    itemCount === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_COST;
  const total = subtotal + shipping;

  return { itemCount, subtotal, shipping, total };
}

function addToCart(productId, size) {
  const product = catalog.find((item) => item.id === productId);
  if (!product) return;

  const existingEntry = cart.find(
    (item) => item.id === productId && item.size === size
  );

  if (existingEntry) {
    existingEntry.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      image: product.image,
      size,
      quantity: 1,
    });
  }

  renderCart();
  pulseCartHeader();

  const { total } = calculateCartTotals();
  showToast(`Added ${product.name} (${size}) · Total ${formatCurrency(total)}`);
}

function updateItemQuantity(productId, size, delta) {
  const target = cart.find((item) => item.id === productId && item.size === size);
  if (!target) return;

  target.quantity += delta;
  if (target.quantity <= 0) {
    cart = cart.filter((item) => !(item.id === productId && item.size === size));
  }

  renderCart();
}

function removeFromCart(productId, size) {
  cart = cart.filter((item) => !(item.id === productId && item.size === size));
  renderCart();
}

function clearCart() {
  cart = [];
  renderCart();
}

function renderCart() {
  const { itemCount, subtotal, shipping, total } = calculateCartTotals();

  // Clear and rebuild cart list via DOM manipulation
  cartItemsListEl.innerHTML = '';

  if (cart.length === 0) {
    cartEmptyEl.hidden = false;
    clearCartBtn.disabled = true;
    checkoutBtn.disabled = true;
  } else {
    cartEmptyEl.hidden = true;
    clearCartBtn.disabled = false;
    checkoutBtn.disabled = false;

    cart.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'cart-item';

      const img = document.createElement('img');
      img.className = 'cart-item-thumb';
      img.src = item.image;
      img.alt = item.name;

      const body = document.createElement('div');
      body.className = 'cart-item-body';

      const topRow = document.createElement('div');
      topRow.className = 'cart-item-top';

      const title = document.createElement('h3');
      title.className = 'cart-item-name';
      title.textContent = item.name;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'cart-item-remove';
      removeBtn.setAttribute('aria-label', `Remove ${item.name} size ${item.size}`);
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => removeFromCart(item.id, item.size));

      topRow.appendChild(title);
      topRow.appendChild(removeBtn);

      const meta = document.createElement('p');
      meta.className = 'cart-item-meta';
      meta.textContent = `Size ${item.size} · ${formatCurrency(item.price)} each`;

      const bottomRow = document.createElement('div');
      bottomRow.className = 'cart-item-bottom';

      const stepper = document.createElement('div');
      stepper.className = 'qty-stepper';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.className = 'qty-btn';
      decBtn.setAttribute('aria-label', `Decrease quantity of ${item.name}`);
      decBtn.textContent = '−';
      decBtn.addEventListener('click', () => updateItemQuantity(item.id, item.size, -1));

      const qtyVal = document.createElement('span');
      qtyVal.className = 'qty-val';
      qtyVal.textContent = String(item.quantity);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.className = 'qty-btn';
      incBtn.setAttribute('aria-label', `Increase quantity of ${item.name}`);
      incBtn.textContent = '+';
      incBtn.addEventListener('click', () => updateItemQuantity(item.id, item.size, 1));

      stepper.appendChild(decBtn);
      stepper.appendChild(qtyVal);
      stepper.appendChild(incBtn);

      const lineSubtotal = document.createElement('span');
      lineSubtotal.className = 'cart-item-subtotal';
      lineSubtotal.textContent = formatCurrency(item.price * item.quantity);

      bottomRow.appendChild(stepper);
      bottomRow.appendChild(lineSubtotal);

      body.appendChild(topRow);
      body.appendChild(meta);
      body.appendChild(bottomRow);

      li.appendChild(img);
      li.appendChild(body);
      cartItemsListEl.appendChild(li);
    });
  }

  // Real-time totals across header, hero, and bag summary
  const formattedSubtotal = formatCurrency(subtotal);
  const formattedTotal = formatCurrency(total);

  headerCartCountEl.textContent = String(itemCount);
  headerCartTotalEl.textContent = formattedTotal;
  heroLiveTotalEl.textContent = formattedTotal;
  cartCountBadgeEl.textContent = itemCount === 1 ? '1 item' : `${itemCount} items`;

  summaryItemsCountEl.textContent = String(itemCount);
  summarySubtotalEl.textContent = formattedSubtotal;
  summaryShippingEl.textContent =
    itemCount === 0
      ? '$0.00'
      : shipping === 0
        ? 'Complimentary'
        : formatCurrency(shipping);
  summaryTotalEl.textContent = formattedTotal;

  // Shipping progress bar
  const progressRatio = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  shippingFillEl.style.width = `${progressRatio}%`;

  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    shippingFillEl.classList.add('unlocked');
    shippingTextEl.textContent = 'Complimentary express shipping unlocked';
  } else {
    shippingFillEl.classList.remove('unlocked');
    const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
    shippingTextEl.textContent = `Add ${formatCurrency(remaining)} for complimentary express shipping`;
  }
}

function pulseCartHeader() {
  headerCartBtn.classList.remove('pulse');
  void headerCartBtn.offsetWidth;
  headerCartBtn.classList.add('pulse');
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastRegionEl.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 2600);
}

function applyCollectionFilters() {
  const query = uiState.searchQuery.trim().toLowerCase();

  const matchingItems = catalog.filter((item) => {
    const matchesCategory =
      uiState.category === 'all' || item.category === uiState.category;
    const matchesQuery =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.fabric.toLowerCase().includes(query) ||
      item.desc.toLowerCase().includes(query);

    return matchesCategory && matchesQuery;
  });

  matchingItems.sort((a, b) => {
    if (uiState.sortBy === 'price-asc') return a.price - b.price;
    if (uiState.sortBy === 'price-desc') return b.price - a.price;
    if (uiState.sortBy === 'name-asc') return a.name.localeCompare(b.name);
    return a.featuredOrder - b.featuredOrder;
  });

  catalog.forEach((item) => {
    item.element.hidden = !matchingItems.includes(item);
  });

  matchingItems.forEach((item) => {
    collectionGrid.appendChild(item.element);
  });

  visibleCountEl.textContent = String(matchingItems.length);
  noResultsEl.hidden = matchingItems.length > 0;
}

function setActiveCategory(category) {
  uiState.category = category;

  navLinks.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === category);
  });
  filterPills.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === category);
  });

  applyCollectionFilters();
}

function openCartDrawer() {
  cartPanel.classList.add('is-open');
  cartBackdrop.hidden = false;
  headerCartBtn.setAttribute('aria-expanded', 'true');
}

function closeCartDrawer() {
  cartPanel.classList.remove('is-open');
  cartBackdrop.hidden = true;
  headerCartBtn.setAttribute('aria-expanded', 'false');
}

function openQuickView(productId) {
  const product = catalog.find((item) => item.id === productId);
  if (!product) return;

  uiState.modalItemId = product.id;
  modalImageEl.src = product.image;
  modalImageEl.alt = product.name;
  modalCategoryEl.textContent = product.category;
  modalTitleEl.textContent = product.name;
  modalPriceEl.textContent = formatCurrency(product.price);
  modalDescEl.textContent = product.desc;
  modalFabricEl.textContent = product.fabric;
  modalSkuEl.textContent = product.id;

  const cardSize = getSelectedSizeForCard(product.element);
  modalSizeSelector.querySelectorAll('.size-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.size === cardSize);
  });

  quickViewModal.hidden = false;
}

function closeQuickView() {
  quickViewModal.hidden = true;
  uiState.modalItemId = null;
}

// --------------------------------------------------------------------------
// Event Bindings
// --------------------------------------------------------------------------

// Size selection inside each <figure> card
garmentCards.forEach((card) => {
  const sizeButtons = card.querySelectorAll('.size-btn');
  sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sizeButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  const addBtn = card.querySelector('.add-to-cart-btn');
  addBtn.addEventListener('click', () => {
    const size = getSelectedSizeForCard(card);
    addToCart(card.dataset.id, size);

    addBtn.classList.add('is-added');
    const labelSpan = addBtn.querySelector('span');
    const originalText = labelSpan.textContent;
    labelSpan.textContent = 'Added';

    window.setTimeout(() => {
      addBtn.classList.remove('is-added');
      labelSpan.textContent = originalText;
    }, 850);
  });

  const quickViewBtn = card.querySelector('.quick-view-btn');
  quickViewBtn.addEventListener('click', () => openQuickView(card.dataset.id));
});

// Category filters (header + pill bar)
[...navLinks, ...filterPills].forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveCategory(btn.dataset.filter);
  });
});

// Search & Sort
searchInput.addEventListener('input', (event) => {
  uiState.searchQuery = event.target.value;
  applyCollectionFilters();
});

sortSelect.addEventListener('change', (event) => {
  uiState.sortBy = event.target.value;
  applyCollectionFilters();
});

resetFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  uiState.searchQuery = '';
  sortSelect.value = 'featured';
  uiState.sortBy = 'featured';
  setActiveCategory('all');
});

// Cart panel controls
headerCartBtn.addEventListener('click', () => {
  if (window.innerWidth <= 1080) {
    openCartDrawer();
  } else {
    cartPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

closeCartBtn.addEventListener('click', closeCartDrawer);
cartBackdrop.addEventListener('click', closeCartDrawer);
clearCartBtn.addEventListener('click', clearCart);

// Quick View modal controls
modalSizeSelector.querySelectorAll('.size-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    modalSizeSelector.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

modalAddBtn.addEventListener('click', () => {
  if (!uiState.modalItemId) return;
  const activeModalSizeBtn = modalSizeSelector.querySelector('.size-btn.active');
  const size = activeModalSizeBtn ? activeModalSizeBtn.dataset.size : 'M';
  addToCart(uiState.modalItemId, size);
  closeQuickView();
});

modalCloseBtn.addEventListener('click', closeQuickView);
quickViewModal.addEventListener('click', (event) => {
  if (event.target === quickViewModal) closeQuickView();
});

// Checkout confirmation flow
checkoutBtn.addEventListener('click', () => {
  if (cart.length === 0) return;
  const { itemCount, total } = calculateCartTotals();
  checkoutModalSummaryEl.textContent =
    `Your order of ${itemCount} ${itemCount === 1 ? 'garment' : 'garments'} totaling ${formatCurrency(total)} has been placed. Thank you for shopping with StyleRack.`;
  checkoutModal.hidden = false;
  closeCartDrawer();
});

checkoutDoneBtn.addEventListener('click', () => {
  checkoutModal.hidden = true;
  clearCart();
});

checkoutModal.addEventListener('click', (event) => {
  if (event.target === checkoutModal) checkoutModal.hidden = true;
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!quickViewModal.hidden) closeQuickView();
    if (!checkoutModal.hidden) checkoutModal.hidden = true;
    if (cartPanel.classList.contains('is-open')) closeCartDrawer();
  }
});

// Initial render
renderCart();
applyCollectionFilters();
