/**
 * SOLE PRO — main.js
 * Responsabilidades:
 *  - Catálogo de productos
 *  - Renderizado de tarjetas
 *  - Filtros por categoría
 *  - Header scroll effect
 *  - Animaciones de entrada (IntersectionObserver)
 *  - Integración con carrito (storage compartido)
 *  - Toast global
 */

'use strict';

/* ══════════════════════════════════════════════
  1. CATÁLOGO DE PRODUCTOS
══════════════════════════════════════════════ */
const PRODUCTS = [
  {
    id: 1,
    name: 'Predator Elite FG',
    brand: 'Adidas',
    category: 'futbol',
    price: 18900,
    oldPrice: 24900,
    badge: 'sale',
    sizes: [39, 40, 41, 42, 43, 44],
    desc: 'Control total de la pelota con tecnología HYBRIDTOUCH en la capellada. Para jugadores creativos.',
    Image: './img/botines-de-futbol-adidas-predator-elite-fg-blanco-4.jpg',
  },
  {
    id: 2,
    name: 'Mercurial Superfly IX',
    brand: 'Nike',
    category: 'futbol',
    price: 22500,
    oldPrice: null,
    badge: 'new',
    sizes: [38, 39, 40, 41, 42, 43],
    desc: 'Velocidad pura. Suela NikeGrip y botines específicos para césped natural y artificial.',
  },
  {
    id: 3,
    name: 'Phantom GX Elite',
    brand: 'Nike',
    category: 'futbol',
    price: 20100,
    oldPrice: null,
    badge: null,
    sizes: [40, 41, 42, 43, 44],
    desc: 'Precisión quirúrgica. Diseñado para mediocampistas con exigencia técnica máxima.',
  },
  {
    id: 4,
    name: 'Future 7 Pro Indoor',
    brand: 'Puma',
    category: 'indoor',
    price: 14200,
    oldPrice: 17500,
    badge: 'sale',
    sizes: [39, 40, 41, 42, 43],
    desc: 'Suela plana de goma para máximo agarre en superficies de parqué y hormigón.',
  },
  {
    id: 5,
    name: 'King Pro IT',
    brand: 'Puma',
    category: 'indoor',
    price: 11800,
    oldPrice: null,
    badge: null,
    sizes: [38, 39, 40, 41, 42],
    desc: 'Clásico reinventado. Cuero genuino premium para indoor con amortiguación reforzada.',
  },
  {
    id: 6,
    name: 'Copa Pure.1 Street',
    brand: 'Adidas',
    category: 'urbano',
    price: 16400,
    oldPrice: null,
    badge: 'new',
    sizes: [40, 41, 42, 43, 44, 45],
    desc: 'Estilo de cancha en las calles. Cuero K-Leather y suela vulcanizada de alto grip.',
  },
  {
    id: 7,
    name: 'Tiempo Legend X Elite',
    brand: 'Nike',
    category: 'futbol',
    price: 25800,
    oldPrice: null,
    badge: 'limited',
    sizes: [41, 42, 43, 44],
    desc: 'Edición limitada. Cuero ACC y suela Chevron para jugadores de pase y control.',
  },
  {
    id: 8,
    name: 'Ultra Match FG/AG',
    brand: 'Puma',
    category: 'futbol',
    price: 13500,
    oldPrice: 16000,
    badge: 'sale',
    sizes: [38, 39, 40, 41, 42, 43, 44],
    desc: 'Versatilidad total. Compatible con césped natural y artificial de última generación.',
  },
];

/* ══════════════════════════════════════════════
  2. CARRITO — ACCESO A localStorage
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

  add(product, size) {
    const items = this.getAll();
    const existing = items.find(i => i.id === product.id && i.size === size);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, 10);
    } else {
      items.push({
        id: product.id,
        name: product.name,
        brand: product.brand,
        Image: product.Image,
        price: product.price,
        size,
        qty: 1,
      });
    }
    this.save(items);
    return items;
  },

  totalItems() {
    return this.getAll().reduce((acc, i) => acc + i.qty, 0);
  },
};

/* ══════════════════════════════════════════════
  3. TOAST NOTIFICATION
══════════════════════════════════════════════ */
let toastTimeout = null;

function showToast(msg, sub = '', icon = '✅') {
  const toast = document.getElementById('toast');
  const msgEl  = document.getElementById('toastMsg');
  const subEl  = document.getElementById('toastSub');
  const iconEl = document.getElementById('toastIcon');

  if (!toast) return;

  msgEl.textContent  = msg;
  subEl.textContent  = sub;
  iconEl.textContent = icon;
  toast.classList.add('show');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3000);
}

/* ══════════════════════════════════════════════
  4. ACTUALIZAR BADGE DEL HEADER
══════════════════════════════════════════════ */
function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  const total = CartStore.totalItems();
  badge.textContent = total;
  badge.classList.toggle('visible', total > 0);
}

/* ══════════════════════════════════════════════
  5. RENDERIZAR TARJETA DE PRODUCTO
══════════════════════════════════════════════ */
function buildBadgeHTML(badge) {
  if (!badge) return '';
  const map = { new: ['badge--new', 'Nuevo'], sale: ['badge--sale', 'Oferta'], limited: ['badge--limited', 'Limitado'] };
  const [cls, label] = map[badge] || [];
  if (!cls) return '';
  return `<span class="badge ${cls}">${label}</span>`;
}

function renderProductCard(product) {
  const priceFormatted    = `$${product.price.toLocaleString('es-AR')}`;
  const oldPriceFormatted = product.oldPrice ? `$${product.oldPrice.toLocaleString('es-AR')}` : '';

  const sizesHTML = product.sizes
    .map(s => `<span class="size-chip" data-size="${s}">${s}</span>`)
    .join('');

  return `
    <article class="product-card fade-up" data-category="${product.category}" data-id="${product.id}">
      <div class="product-card__img-wrap">
        <span aria-hidden="true"><img src="${product.Image}" alt="${product.name}" /></span>
        <div class="product-card__badges">
          ${buildBadgeHTML(product.badge)}
        </div>
        <button class="product-card__wish" aria-label="Favorito" data-wish="${product.id}">🤍</button>
      </div>

      <div class="product-card__body">
        <div class="product-card__brand">${product.brand}</div>
        <h3 class="product-card__name">${product.name}</h3>
        <p class="product-card__desc">${product.desc}</p>
        <div class="product-card__sizes" data-product-id="${product.id}">
          ${sizesHTML}
        </div>
      </div>

      <div class="product-card__footer">
        <div class="product-card__price">
          <span class="price-current">${priceFormatted}</span>
          ${oldPriceFormatted ? `<span class="price-old">${oldPriceFormatted}</span>` : ''}
        </div>
        <button
          class="add-to-cart-btn"
          data-id="${product.id}"
          aria-label="Agregar al carrito"
          title="Agregar al carrito"
        >+</button>
      </div>
    </article>
  `;
}

/* ══════════════════════════════════════════════
  6. RENDERIZAR GRILLA DE PRODUCTOS
══════════════════════════════════════════════ */
function renderProducts(filter = 'all') {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  const filtered = filter === 'all'
    ? PRODUCTS
    : PRODUCTS.filter(p => p.category === filter);

  grid.innerHTML = filtered.map(renderProductCard).join('');

  // Activar animaciones de entrada
  requestAnimationFrame(() => {
    grid.querySelectorAll('.fade-up').forEach((el, i) => {
      setTimeout(() => el.classList.add('visible'), i * 80);
    });
  });

  // Adjuntar eventos a los chips de talla
  grid.querySelectorAll('.size-chip').forEach(chip => {
    chip.addEventListener('click', handleSizeSelect);
  });

  // Adjuntar eventos a los botones de carrito
  grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', handleAddToCart);
  });

  // Favoritos
  grid.querySelectorAll('.product-card__wish').forEach(btn => {
    btn.addEventListener('click', handleWishToggle);
  });
}

/* ══════════════════════════════════════════════
  7. MANEJADORES DE EVENTOS — PRODUCTOS
══════════════════════════════════════════════ */
function handleSizeSelect(e) {
  const chip      = e.currentTarget;
  const container = chip.closest('.product-card__sizes');
  container.querySelectorAll('.size-chip').forEach(c => c.classList.remove('selected'));
  chip.classList.add('selected');
}

function handleAddToCart(e) {
  const btn       = e.currentTarget;
  const productId = Number(btn.dataset.id);
  const card      = btn.closest('.product-card');
  const selected  = card.querySelector('.size-chip.selected');
  const product   = PRODUCTS.find(p => p.id === productId);

  if (!product) return;

  if (!selected) {
    showToast('Elegí un talle primero', `Para: ${product.name}`, '⚠️');
    // Animar chips
    card.querySelectorAll('.size-chip').forEach(c => {
      c.style.borderColor = 'var(--clr-accent)';
      setTimeout(() => { c.style.borderColor = ''; }, 800);
    });
    return;
  }

  CartStore.add(product, Number(selected.dataset.size));
  updateCartBadge();

  btn.classList.add('added');
  btn.textContent = '✓';
  setTimeout(() => {
    btn.classList.remove('added');
    btn.textContent = '+';
  }, 1200);

  showToast(`¡${product.name} agregado!`, `Talle ${selected.dataset.size}`, '🛒');
}

function handleWishToggle(e) {
  const btn = e.currentTarget;
  const isFav = btn.textContent === '❤️';
  btn.textContent = isFav ? '🤍' : '❤️';
  showToast(
    isFav ? 'Eliminado de favoritos' : '¡Agregado a favoritos!',
    '',
    isFav ? '🤍' : '❤️'
  );
}

/* ══════════════════════════════════════════════
  8. FILTROS
══════════════════════════════════════════════ */
function initFilters() {
  const filtersContainer = document.getElementById('filters');
  if (!filtersContainer) return;

  filtersContainer.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    filtersContainer.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderProducts(btn.dataset.filter);
  });
}

/* ══════════════════════════════════════════════
  9. HEADER SCROLL EFFECT
══════════════════════════════════════════════ */
function initHeaderScroll() {
  const header = document.getElementById('header');
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 60);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ══════════════════════════════════════════════
  10. INTERSECTION OBSERVER — FADE ELEMENTS
══════════════════════════════════════════════ */
function initFadeObserver() {
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  document.querySelectorAll('.fade-up:not(.product-card)').forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════
  11. SMOOTH SCROLL — ANCHOR LINKS
══════════════════════════════════════════════ */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}

/* ══════════════════════════════════════════════
  12. INIT
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  renderProducts('all');
  initFilters();
  initHeaderScroll();
  initFadeObserver();
  initSmoothScroll();
});