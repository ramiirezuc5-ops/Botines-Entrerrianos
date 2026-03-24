/**
 * SOLE PRO — carrito.js
 * Responsabilidades:
 *  - Leer y mostrar ítems del carrito
 *  - Cambiar cantidad por ítem
 *  - Eliminar ítems con animación
 *  - Calcular subtotal, envío y total
 *  - Aplicar cupón de descuento
 *  - Finalizar compra (modal de confirmación)
 *  - Actualizar badge del header
 *  - Toast feedback
 */

'use strict';

/* ══════════════════════════════════════════════
  1. CART STORE (idéntico al de main.js)
══════════════════════════════════════════════ */
const CartStore = {
  KEY: 'solepro_cart',

  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch {
      return [];
    }
  },

  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
  },

  updateQty(id, size, delta) {
    const items = this.getAll();
    const item  = items.find(i => i.id === id && i.size === size);
    if (!item) return items;
    item.qty = Math.max(1, Math.min(item.qty + delta, 10));
    this.save(items);
    return items;
  },

  remove(id, size) {
    const items = this.getAll().filter(i => !(i.id === id && i.size === size));
    this.save(items);
    return items;
  },

  clear() {
    localStorage.removeItem(this.KEY);
  },

  totalItems() {
    return this.getAll().reduce((acc, i) => acc + i.qty, 0);
  },

  subtotal() {
    return this.getAll().reduce((acc, i) => acc + i.price * i.qty, 0);
  },
};

/* ══════════════════════════════════════════════
  2. CUPONES VÁLIDOS
══════════════════════════════════════════════ */
const COUPONS = {
  SOLE20: { type: 'percent', value: 20, label: '20% de descuento' },
  ENVIO:  { type: 'shipping', value: 0, label: 'Envío gratis' },
  PROMO5: { type: 'fixed', value: 5000, label: '$5.000 de descuento' },
};

let appliedCoupon = null;

/* ══════════════════════════════════════════════
  3. TOAST
══════════════════════════════════════════════ */
let toastTimeout = null;

function showToast(msg, sub = '', icon = '✅') {
  const toast  = document.getElementById('toast');
  const msgEl  = document.getElementById('toastMsg');
  const subEl  = document.getElementById('toastSub');
  const iconEl = document.getElementById('toastIcon');
  if (!toast) return;

  msgEl.textContent  = msg;
  subEl.textContent  = sub;
  iconEl.textContent = icon;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3200);
}

/* ══════════════════════════════════════════════
  4. FORMATEAR MONEDA
══════════════════════════════════════════════ */
function fmt(num) {
  return `$${num.toLocaleString('es-AR')}`;
}

/* ══════════════════════════════════════════════
  5. RENDERIZAR ÍTEMS
══════════════════════════════════════════════ */
function renderCart() {
  const itemsContainer = document.getElementById('cartItems');
  const cartLayout     = document.getElementById('cartLayout');
  const countEl        = document.getElementById('cartCount');
  if (!itemsContainer) return;

  const items = CartStore.getAll();

  // Actualizar contador en header
  const total = CartStore.totalItems();
  updateCartBadge();

  if (countEl) {
    countEl.textContent = total === 0
      ? 'Tu carrito está vacío'
      : `${total} producto${total !== 1 ? 's' : ''} seleccionado${total !== 1 ? 's' : ''}`;
  }

  if (items.length === 0) {
    // Carrito vacío
    itemsContainer.innerHTML = '';
    if (cartLayout) {
      cartLayout.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty__icon">🛒</div>
          <h2 class="cart-empty__title t-display">Tu carrito está vacío</h2>
          <p class="cart-empty__desc">Explorá nuestra colección y encontrá el par perfecto para vos.</p>
          <a href="index.html" class="btn btn--primary btn--lg" style="margin-top:var(--sp-4);">
            Ver Colección
          </a>
        </div>
      `;
    }
    return;
  }

  // Render ítems
  itemsContainer.innerHTML = items.map(item => `
    <div class="cart-item"
        data-id="${item.id}"
        data-size="${item.size}"
        role="listitem">

      <div class="cart-item__img" aria-hidden="true">${item.emoji}</div>

      <div class="cart-item__info">
        <div class="cart-item__brand">${item.brand}</div>
        <div class="cart-item__name">${item.name}</div>
        <div class="cart-item__meta">
          <span>Talle ${item.size}</span>
          <span>${fmt(item.price)} c/u</span>
        </div>
      </div>

      <div class="cart-item__controls">
        <div class="cart-item__price">${fmt(item.price * item.qty)}</div>

        <div class="qty-control" aria-label="Cantidad">
          <button class="qty-control__btn"
                  data-action="dec"
                  data-id="${item.id}"
                  data-size="${item.size}"
                  aria-label="Disminuir cantidad">−</button>
          <span class="qty-control__val">${item.qty}</span>
          <button class="qty-control__btn"
                  data-action="inc"
                  data-id="${item.id}"
                  data-size="${item.size}"
                  aria-label="Aumentar cantidad">+</button>
        </div>

        <button class="cart-item__remove"
                data-id="${item.id}"
                data-size="${item.size}"
                aria-label="Eliminar del carrito">
          🗑️ Eliminar
        </button>
      </div>

    </div>
  `).join('');

  updateSummary();
  attachItemEvents();
}

/* ══════════════════════════════════════════════
  6. EVENTOS DE ÍTEMS
══════════════════════════════════════════════ */
function attachItemEvents() {
  const container = document.getElementById('cartItems');
  if (!container) return;

  // Delegación de eventos
  container.addEventListener('click', e => {
    // Cambiar cantidad
    const qtyBtn = e.target.closest('.qty-control__btn');
    if (qtyBtn) {
      const { id, size, action } = qtyBtn.dataset;
      CartStore.updateQty(Number(id), Number(size), action === 'inc' ? 1 : -1);
      renderCart();
      return;
    }

    // Eliminar ítem
    const removeBtn = e.target.closest('.cart-item__remove');
    if (removeBtn) {
      const { id, size } = removeBtn.dataset;
      const cartItem = removeBtn.closest('.cart-item');

      cartItem.classList.add('removing');
      setTimeout(() => {
        CartStore.remove(Number(id), Number(size));
        renderCart();
        showToast('Producto eliminado', '', '🗑️');
      }, 300);
    }
  });
}

/* ══════════════════════════════════════════════
  7. RESUMEN DE ORDEN
══════════════════════════════════════════════ */
function updateSummary() {
  const subtotal    = CartStore.subtotal();
  const FREE_SHIP   = 15000; // envío gratis sobre este monto
  let shipping      = subtotal >= FREE_SHIP ? 0 : 2500;
  let discount      = 0;

  // Aplicar cupón
  if (appliedCoupon) {
    const coupon = COUPONS[appliedCoupon];
    if (coupon.type === 'percent') {
      discount = Math.round(subtotal * coupon.value / 100);
    } else if (coupon.type === 'fixed') {
      discount = Math.min(coupon.value, subtotal);
    } else if (coupon.type === 'shipping') {
      shipping = 0;
    }
  }

  const total = subtotal - discount + shipping;

  // DOM
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  set('summarySubtotal', fmt(subtotal));
  set('summaryShipping', shipping === 0 ? 'Gratis 🎉' : fmt(shipping));
  set('summaryTotal', fmt(total));

  const discountRow = document.getElementById('discountRow');
  if (discountRow) {
    discountRow.style.display = discount > 0 ? 'flex' : 'none';
    set('summaryDiscount', `-${fmt(discount)}`);
  }
}

/* ══════════════════════════════════════════════
  8. CUPÓN
══════════════════════════════════════════════ */
function initCoupon() {
  const btn    = document.getElementById('couponBtn');
  const input  = document.getElementById('couponInput');
  const msgEl  = document.getElementById('couponMsg');
  if (!btn || !input || !msgEl) return;

  btn.addEventListener('click', () => {
    const code = input.value.trim().toUpperCase();

    if (!code) {
      setCouponMsg('Ingresá un código', 'var(--clr-text-muted)');
      return;
    }

    if (COUPONS[code]) {
      appliedCoupon = code;
      input.disabled = true;
      btn.disabled   = true;
      btn.textContent = '✓';
      setCouponMsg(`✅ Código aplicado: ${COUPONS[code].label}`, 'var(--clr-success)');
      updateSummary();
      showToast('Código aplicado', COUPONS[code].label, '🎉');
    } else {
      setCouponMsg('❌ Código inválido o vencido', 'var(--clr-danger)');
      input.style.borderColor = 'var(--clr-danger)';
      setTimeout(() => { input.style.borderColor = ''; }, 1500);
    }
  });

  // Enter key
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') btn.click();
  });
}

function setCouponMsg(msg, color) {
  const el = document.getElementById('couponMsg');
  if (!el) return;
  el.textContent = msg;
  el.style.color = color;
}

/* ══════════════════════════════════════════════
  9. CHECKOUT
══════════════════════════════════════════════ */
function initCheckout() {
  const btn   = document.getElementById('checkoutBtn');
  const modal = document.getElementById('checkoutModal');
  const orderNumEl = document.getElementById('modalOrderNum');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const items = CartStore.getAll();
    if (items.length === 0) {
      showToast('Tu carrito está vacío', 'Agregá productos primero', '⚠️');
      return;
    }

    // Simular número de orden
    const orderNum = `#SPR-${Date.now().toString().slice(-8).toUpperCase()}`;
    if (orderNumEl) orderNumEl.textContent = `Número de pedido: ${orderNum}`;

    // Mostrar modal
    if (modal) {
      modal.style.display = 'flex';
      // Limpiar carrito
      CartStore.clear();
    }
  });

  // Cerrar modal al hacer click en backdrop
  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
  }
}

/* ══════════════════════════════════════════════
  10. HEADER BADGE
══════════════════════════════════════════════ */
function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  const total = CartStore.totalItems();
  badge.textContent = total;
  badge.classList.toggle('visible', total > 0);
}

/* ══════════════════════════════════════════════
  11. HEADER SCROLL
══════════════════════════════════════════════ */
function initHeaderScroll() {
  const header = document.getElementById('header');
  if (!header) return;
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
}

/* ══════════════════════════════════════════════
  12. INIT
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  initCoupon();
  initCheckout();
  initHeaderScroll();
});