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
const catalogContainer = document.getElementById('catalog-container');
const resultCount = document.getElementById('result-count');

let areaTimer = null;

function currentFilters() {
  return {
    q: quickSearchInput.value.trim(),
    category: categorySelect.value,
    condition: conditionSelect.value,
    status: statusSelect.value,
    area: areaInput.value.trim(),
  };
}

function hasActiveFilters(filters) {
  return Boolean(filters.q || filters.category || filters.condition || filters.status || filters.area);
}

function renderLoading() {
  resultCount.textContent = 'Memuatkan iklan...';
  catalogContainer.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>Memuatkan katalog barangan terpakai</h3>
      <p>Sila tunggu sebentar sementara senarai iklan terkini diambil daripada pelayan.</p>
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
  resultCount.textContent = `${items.length} iklan barangan`;
  const cards = items
    .map((item, idx) => {
      const media = item.imageUrl
        ? `<img src="${escapeHtml(item.imageUrl)}" alt="Gambar ${escapeHtml(item.title)}" width="400" height="300"${
            idx === 0 ? ' fetchpriority="high"' : ' loading="lazy"'
          }>`
        : `<div class="item-placeholder" aria-label="Tiada gambar dimuat naik">
             <span>Tiada gambar dimuat naik</span>
             <span>${escapeHtml(item.category)}</span>
           </div>`;

      return `
        <article class="item-card">
          <div class="item-media">
            ${media}
            <span class="media-badge-tl">${escapeHtml(item.category)}</span>
            <span class="media-badge-br">${escapeHtml(item.area)}</span>
          </div>
          <div class="item-body">
            <div class="item-tags">
              <span class="tag ${statusTagClass(item.status)}">${escapeHtml(item.status)}</span>
              <span class="tag tag-category">${escapeHtml(item.condition)}</span>
            </div>
            <span class="donor-line">Penderma: ${escapeHtml(item.ownerName)}</span>
            <h3 class="item-title">
              <a href="/item.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a>
            </h3>
            <p class="item-excerpt">${escapeHtml(item.description)}</p>
            <div class="item-meta">
              <span>${escapeHtml(item.area)}</span>
              <span>${escapeHtml(formatDateMalay(item.createdAt))}</span>
            </div>
            <div class="item-footer-action">
              <a class="btn btn-secondary" href="/item.html?id=${encodeURIComponent(item.id)}">Mohon Barangan Ini (RM 0)</a>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  catalogContainer.innerHTML = `<div class="items-grid">${cards}</div>`;
}

async function loadCatalog() {
  const filters = currentFilters();
  renderLoading();
  try {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const { items } = await apiRequest(`/api/items${queryString}`);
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
  quickSearchInput.value = '';
  categorySelect.value = '';
  conditionSelect.value = '';
  statusSelect.value = '';
  areaInput.value = '';
  loadCatalog();
}

quickSearchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadCatalog();
  document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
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

async function init() {
  await initShell('catalog');
  await loadCatalog();
}

init();
