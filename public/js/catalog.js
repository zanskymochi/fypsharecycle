import { apiRequest } from './api.js';
import { escapeHtml, formatDateMalay, initShell, statusTagClass } from './ui.js';

const quickSearchForm = document.getElementById('quick-search-form');
const quickSearchInput = document.getElementById('quick-search-input');
const filterForm = document.getElementById('filter-form');
const categorySelect = document.getElementById('filter-category');
const conditionSelect = document.getElementById('filter-condition');
const statusSelect = document.getElementById('filter-status');
const areaInput = document.getElementById('filter-area');
const resetBtn = document.getElementById('reset-filters-btn');
const categoryPillsEl = document.getElementById('category-pills');
const conditionPillsEl = document.getElementById('condition-pills');
const activeFiltersEl = document.getElementById('active-filters');
const catalogContainer = document.getElementById('catalog-container');
const resultCount = document.getElementById('result-count');
const backToTopBtn = document.getElementById('back-to-top-btn');
const welcomeScreen = document.getElementById('welcome-screen');
const welcomeSwipeTrack = document.getElementById('welcome-swipe-track');
const welcomeSwipeThumb = document.getElementById('welcome-swipe-thumb');
const welcomeSwipeFill = document.getElementById('welcome-swipe-fill');
const welcomeSwipeLabel = document.getElementById('welcome-swipe-label');

let areaTimer = null;
let searchTimer = null;
let categoryCountsLoaded = false;

function currentFilters() {
  return {
    q: quickSearchInput ? quickSearchInput.value.trim() : '',
    category: categorySelect.value,
    condition: conditionSelect.value,
    status: statusSelect.value,
    area: areaInput.value.trim(),
  };
}

function hasActiveFilters(filters) {
  return Boolean(filters.q || filters.category || filters.condition || filters.status || filters.area);
}

function renderActiveFilterChips(filters) {
  const labels = [
    { key: 'q', prefix: 'Carian' },
    { key: 'category', prefix: 'Kategori' },
    { key: 'condition', prefix: 'Keadaan' },
    { key: 'status', prefix: 'Status' },
    { key: 'area', prefix: 'Kawasan' },
  ];

  const chips = labels
    .filter(({ key }) => Boolean(filters[key]))
    .map(
      ({ key, prefix }) => `
        <button
          type="button"
          class="filter-chip"
          data-clear-filter="${key}"
          aria-label="Buang penapis ${prefix}: ${escapeHtml(filters[key])}"
        >
          <span>${prefix}: ${escapeHtml(filters[key])}</span>
          <span aria-hidden="true">&times;</span>
        </button>
      `
    );

  if (chips.length === 0) {
    activeFiltersEl.hidden = true;
    activeFiltersEl.innerHTML = '';
    return;
  }

  activeFiltersEl.innerHTML = chips.join('');
  activeFiltersEl.hidden = false;
}

function renderLoading() {
  resultCount.textContent = 'Memuatkan iklan...';
  const skeletonCard = `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton-media"></div>
      <div class="skeleton-body">
        <div class="skeleton-line short"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line"></div>
      </div>
    </div>
  `;
  catalogContainer.innerHTML = `
    <div class="items-grid" role="status" aria-label="Memuatkan katalog barangan terpakai">
      ${skeletonCard.repeat(4)}
    </div>
  `;
}

function renderError(message) {
  resultCount.textContent = '';
  catalogContainer.innerHTML = `
    <div class="state-panel" role="alert">
      <h3>Katalog gagal dimuatkan</h3>
      <p>${escapeHtml(message)}</p>
      <button type="button" class="btn btn-primary" id="retry-catalog-btn">Cuba Muat Semula</button>
    </div>
  `;
  const retryBtn = document.getElementById('retry-catalog-btn');
  if (retryBtn) retryBtn.addEventListener('click', loadCatalog);
}

function renderEmpty(filtered) {
  resultCount.textContent = '0 iklan ditemui';
  if (filtered) {
    catalogContainer.innerHTML = `
      <div class="state-panel">
        <h3>Tiada barang sepadan dengan penapis anda</h3>
        <p>Cuba tukar kata kunci carian, pilih kategori lain, atau tetapkan semula semua penapis untuk melihat iklan sedia ada.</p>
        <button type="button" class="btn btn-secondary" id="empty-reset-btn">Tetapkan Semula Penapis</button>
      </div>
    `;
    const btn = document.getElementById('empty-reset-btn');
    if (btn) btn.addEventListener('click', resetFilters);
    return;
  }

  catalogContainer.innerHTML = `
    <div class="state-panel">
      <h3>Belum ada iklan barangan percuma lagi</h3>
      <p>Jadilah pengguna pertama berkongsi barang terpakai yang masih elok bersama komuniti anda.</p>
      <a class="btn btn-accent" href="/post.html">Iklankan Barang Percuma</a>
    </div>
  `;
}

function renderItems(items) {
  resultCount.textContent = `${items.length} BARANGAN SEPADAN`;
  const cards = items
    .map((item, idx) => {
      const media = item.imageUrl
        ? `<img src="${escapeHtml(item.imageUrl)}" alt="Gambar ${escapeHtml(item.title)}" width="400" height="300" decoding="async"${
            idx === 0 ? ' fetchpriority="high"' : ' loading="lazy"'
          }>`
        : `<div class="item-placeholder" aria-label="Tiada gambar dimuat naik">
             <span>Tiada gambar dimuat naik</span>
             <span>${escapeHtml(item.category)}</span>
           </div>`;

      return `
        <article class="item-card">
          <div class="item-media">
            <a class="item-media-link" href="/item.html?id=${encodeURIComponent(item.id)}" aria-label="Lihat gambar dan butiran ${escapeHtml(item.title)}">
              ${media}
            </a>
            <span class="media-badge-br">${escapeHtml(item.status)}</span>
          </div>
          <div class="item-body">
            <div class="item-price-line">
              <span class="item-free-tag">Percuma</span>
              <span class="item-date-mono">${escapeHtml(formatDateMalay(item.createdAt))}</span>
            </div>
            <h3 class="item-title">
              <a href="/item.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a>
            </h3>
            <p class="item-sub-mono">${escapeHtml(item.area)} · ${escapeHtml(item.condition)}</p>
          </div>
        </article>
      `;
    })
    .join('');

  catalogContainer.innerHTML = `<div class="items-grid">${cards}</div>`;
}

let isNavigating = false;

function navigateWithImageZoom(cardEl, targetUrl) {
  if (isNavigating) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sourceImg = cardEl?.querySelector('.item-media img');

  if (reduceMotion || !sourceImg) {
    window.location.href = targetUrl;
    return;
  }

  isNavigating = true;
  const rect = sourceImg.getBoundingClientRect();

  const backdrop = document.createElement('div');
  backdrop.className = 'item-zoom-backdrop';

  const clone = document.createElement('img');
  clone.src = sourceImg.currentSrc || sourceImg.src;
  clone.alt = '';
  clone.className = 'item-zoom-clone';
  clone.style.top = `${rect.top}px`;
  clone.style.left = `${rect.left}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;

  document.body.append(backdrop, clone);

  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;
  const cardCenterX = rect.left + rect.width / 2;
  const cardCenterY = rect.top + rect.height / 2;
  const deltaX = (centerX - cardCenterX) * 0.28;
  const deltaY = (centerY - cardCenterY) * 0.28;

  requestAnimationFrame(() => {
    backdrop.classList.add('is-active');
    clone.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(1.18)`;
  });

  setTimeout(() => {
    window.location.href = targetUrl;
  }, 230);
}

catalogContainer.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  const link = event.target.closest('.item-card a[href]');
  if (!link) return;
  event.preventDefault();
  navigateWithImageZoom(link.closest('.item-card'), link.href);
});

window.addEventListener('pageshow', () => {
  isNavigating = false;
  document.querySelectorAll('.item-zoom-backdrop, .item-zoom-clone').forEach((el) => el.remove());
});

function syncFilterPills(selectedCategory, selectedCondition) {
  if (categoryPillsEl) {
    categoryPillsEl.querySelectorAll('[data-quick-category]').forEach((btn) => {
      const val = btn.getAttribute('data-quick-category') || '';
      btn.setAttribute('aria-pressed', String(val === selectedCategory));
    });
  }
  if (conditionPillsEl) {
    conditionPillsEl.querySelectorAll('[data-quick-condition]').forEach((btn) => {
      const val = btn.getAttribute('data-quick-condition') || '';
      btn.setAttribute('aria-pressed', String(val === selectedCondition));
    });
  }
}

function updatePillCounts(allItems) {
  if (!categoryPillsEl || categoryCountsLoaded) return;
  categoryCountsLoaded = true;
  const counts = new Map();
  allItems.forEach((item) => {
    counts.set(item.category, (counts.get(item.category) || 0) + 1);
  });
  categoryPillsEl.querySelectorAll('[data-quick-category]').forEach((btn) => {
    const val = btn.getAttribute('data-quick-category') || '';
    const count = val === '' ? allItems.length : counts.get(val) || 0;
    const baseLabel = val === '' ? 'Semua' : val;
    const labelEl = btn.querySelector('.cat-icon-label');
    if (labelEl) {
      labelEl.innerHTML = `${escapeHtml(baseLabel)} <span class="catalog-pill-count">(${count})</span>`;
    } else {
      btn.innerHTML = `${escapeHtml(baseLabel)} <span class="catalog-pill-count">${count}</span>`;
    }
  });
}

async function loadCatalog() {
  const filters = currentFilters();
  syncFilterPills(filters.category, filters.condition);
  renderActiveFilterChips(filters);
  renderLoading();
  try {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const { items } = await apiRequest(`/api/items${queryString}`);
    if (!hasActiveFilters(filters)) {
      updatePillCounts(items || []);
    }
    if (!items || items.length === 0) {
      renderEmpty(hasActiveFilters(filters));
      return;
    }
    renderItems(items);
  } catch (err) {
    renderError(err.message || 'Tidak dapat menghubungi pelayan.');
  }
}

function resetFilters() {
  if (quickSearchInput) quickSearchInput.value = '';
  categorySelect.value = '';
  conditionSelect.value = '';
  statusSelect.value = '';
  areaInput.value = '';
  loadCatalog();
}

if (quickSearchForm) {
  quickSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(searchTimer);
    loadCatalog();
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
  });
}

if (quickSearchInput) {
  quickSearchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadCatalog, 250);
  });
}

if (categoryPillsEl) {
  categoryPillsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quick-category]');
    if (!btn) return;
    categorySelect.value = btn.getAttribute('data-quick-category') || '';
    loadCatalog();
  });
}

if (conditionPillsEl) {
  conditionPillsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quick-condition]');
    if (!btn) return;
    conditionSelect.value = btn.getAttribute('data-quick-condition') || '';
    loadCatalog();
  });
}

activeFiltersEl.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-clear-filter]');
  if (!chip) return;
  const key = chip.getAttribute('data-clear-filter');
  if (key === 'q') quickSearchInput.value = '';
  if (key === 'category') categorySelect.value = '';
  if (key === 'condition') conditionSelect.value = '';
  if (key === 'status') statusSelect.value = '';
  if (key === 'area') areaInput.value = '';
  loadCatalog();
});

window.addEventListener(
  'scroll',
  () => {
    backToTopBtn.hidden = window.scrollY < 360;
  },
  { passive: true }
);

backToTopBtn.addEventListener('click', () => {
  const target = document.getElementById('katalog') || document.body;
  target.scrollIntoView({ behavior: 'smooth' });
});

categorySelect.addEventListener('change', loadCatalog);
conditionSelect.addEventListener('change', loadCatalog);
statusSelect.addEventListener('change', loadCatalog);

areaInput.addEventListener('input', () => {
  clearTimeout(areaTimer);
  areaTimer = setTimeout(loadCatalog, 300);
});

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadCatalog();
});

resetBtn.addEventListener('click', resetFilters);

function initWelcomeScreen() {
  if (!welcomeScreen || !welcomeSwipeTrack || !welcomeSwipeThumb) return;
  const WELCOME_KEY = 'sharecycle_welcomed';
  const forceWelcome = new URLSearchParams(window.location.search).get('welcome') === '1';

  if (!forceWelcome && sessionStorage.getItem(WELCOME_KEY) === '1') {
    return;
  }

  let dismissed = false;
  let dragging = false;
  let startX = 0;
  let currentX = 0;
  let touchStartY = 0;

  const welcomeRecipient = document.getElementById('welcome-recipient');

  const maxOffset = () => {
    const recipientReserve = welcomeRecipient ? welcomeRecipient.offsetWidth + 8 : 8;
    return Math.max(1, welcomeSwipeTrack.clientWidth - welcomeSwipeThumb.offsetWidth - recipientReserve);
  };

  const setThumbProgress = (offsetPx) => {
    const limit = maxOffset();
    const clamped = Math.max(0, Math.min(offsetPx, limit));
    currentX = clamped;
    const ratio = clamped / limit;
    welcomeSwipeThumb.style.transform = `translateX(${clamped}px)`;
    if (welcomeSwipeFill) {
      welcomeSwipeFill.style.transform = `scaleX(${ratio})`;
    }
    if (welcomeSwipeLabel) {
      welcomeSwipeLabel.style.opacity = String(Math.max(0, 1 - ratio * 1.6));
    }
    welcomeSwipeTrack.classList.toggle('is-receiving', ratio >= 0.65);
  };

  const dismissWelcome = () => {
    if (dismissed) return;
    dismissed = true;
    sessionStorage.setItem(WELCOME_KEY, '1');
    setThumbProgress(maxOffset());

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      welcomeScreen.hidden = true;
      return;
    }

    welcomeSwipeTrack.classList.add('is-delivered');
    setTimeout(() => {
      welcomeScreen.classList.add('is-leaving');
      setTimeout(() => {
        welcomeScreen.hidden = true;
        welcomeScreen.classList.remove('is-leaving');
        welcomeSwipeTrack.classList.remove('is-delivered', 'is-receiving');
      }, 450);
    }, 420);
  };

  welcomeScreen.hidden = false;
  welcomeSwipeThumb.focus();

  welcomeSwipeThumb.addEventListener('pointerdown', (event) => {
    if (dismissed) return;
    dragging = true;
    startX = event.clientX - currentX;
    welcomeSwipeThumb.classList.add('is-dragging');
    welcomeSwipeThumb.setPointerCapture(event.pointerId);
  });

  welcomeSwipeThumb.addEventListener('pointermove', (event) => {
    if (!dragging || dismissed) return;
    setThumbProgress(event.clientX - startX);
  });

  const endDrag = () => {
    if (!dragging || dismissed) return;
    dragging = false;
    welcomeSwipeThumb.classList.remove('is-dragging');
    if (currentX >= maxOffset() * 0.72) {
      dismissWelcome();
    } else {
      setThumbProgress(0);
    }
  };

  welcomeSwipeThumb.addEventListener('pointerup', endDrag);
  welcomeSwipeThumb.addEventListener('pointercancel', endDrag);

  // Keyboard fallback so non-pointer users can enter with Enter, Space, ArrowRight, or Escape.
  welcomeSwipeThumb.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') {
      event.preventDefault();
      dismissWelcome();
    }
  });

  // Also support vertical swipe-up anywhere on the welcome screen for mobile devices.
  welcomeScreen.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length === 1) {
        touchStartY = event.touches[0].clientY;
      }
    },
    { passive: true }
  );

  welcomeScreen.addEventListener(
    'touchend',
    (event) => {
      if (dismissed || !touchStartY || event.changedTouches.length === 0) return;
      const deltaY = touchStartY - event.changedTouches[0].clientY;
      touchStartY = 0;
      if (deltaY >= 70) {
        dismissWelcome();
      }
    },
    { passive: true }
  );

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !welcomeScreen.hidden) {
      dismissWelcome();
    }
  });
}

function initHeroSwipes() {
  const tracks = document.querySelectorAll('.hero-swipe-track');
  const popup = document.getElementById('hero-swipe-popup');
  if (!tracks.length) return;

  const resetters = [];

  tracks.forEach((track) => {
    const thumb = track.querySelector('.hero-swipe-thumb');
    const fill = track.querySelector('.hero-swipe-fill');
    const label = track.querySelector('.hero-swipe-label');
    const target = track.querySelector('.hero-swipe-target');
    const action = track.dataset.swipeAction;
    if (!thumb) return;

    let dragging = false;
    let completed = false;
    let startX = 0;
    let currentX = 0;

    const maxOffset = () => {
      const targetReserve = target ? target.offsetWidth + 10 : 10;
      return Math.max(1, track.clientWidth - thumb.offsetWidth - targetReserve);
    };

    const setProgress = (px) => {
      const limit = maxOffset();
      const clamped = Math.max(0, Math.min(px, limit));
      currentX = clamped;
      const ratio = clamped / limit;
      thumb.style.transform = `translateX(${clamped}px)`;
      if (fill) fill.style.transform = `scaleX(${ratio})`;
      if (label) label.style.opacity = String(Math.max(0, 1 - ratio * 1.6));
      track.classList.toggle('is-near', ratio >= 0.65);
    };

    const resetTrack = () => {
      dragging = false;
      completed = false;
      thumb.classList.remove('is-dragging');
      track.classList.remove('is-done', 'is-near');
      setProgress(0);
      if (popup) popup.hidden = true;
    };
    resetters.push(resetTrack);

    const completeAction = () => {
      if (completed) return;
      completed = true;
      setProgress(maxOffset());
      track.classList.add('is-done');

      if (popup) {
        popup.textContent =
          action === 'donate'
            ? '💚 Barang diserahkan! Membuka halaman Mula Menderma...'
            : '🔍 Menjumpai barangan! Membawa anda ke katalog...';
        popup.hidden = false;
      }

      setTimeout(() => {
        if (action === 'donate') {
          resetTrack();
          window.location.href = '/post.html';
          return;
        }
        const catalogSection = document.getElementById('katalog');
        if (catalogSection) {
          catalogSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        setTimeout(resetTrack, 450);
      }, 420);
    };

    thumb.addEventListener('pointerdown', (event) => {
      if (completed) return;
      dragging = true;
      startX = event.clientX - currentX;
      thumb.classList.add('is-dragging');
      thumb.setPointerCapture(event.pointerId);
    });

    thumb.addEventListener('pointermove', (event) => {
      if (!dragging || completed) return;
      setProgress(event.clientX - startX);
    });

    const endDrag = () => {
      if (!dragging || completed) return;
      dragging = false;
      thumb.classList.remove('is-dragging');
      if (currentX >= maxOffset() * 0.7) {
        completeAction();
      } else {
        setProgress(0);
      }
    };

    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);

    thumb.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') {
        event.preventDefault();
        completeAction();
      }
    });
  });

  // Reset tracks when returning to the page via browser back/forward cache.
  window.addEventListener('pageshow', () => {
    resetters.forEach((reset) => reset());
  });
}

async function init() {
  initWelcomeScreen();
  initHeroSwipes();
  await initShell('catalog');
  await loadCatalog();
}

init();
