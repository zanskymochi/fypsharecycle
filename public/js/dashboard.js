import { apiRequest } from './api.js';
import {
  bindModal,
  escapeHtml,
  formatDateMalay,
  initShell,
  requestStatusTagClass,
  showToast,
  statusTagClass,
} from './ui.js';

const gateEl = document.getElementById('dashboard-gate');
const workspaceEl = document.getElementById('dashboard-workspace');
const deleteBackdrop = document.getElementById('dashboard-delete-modal');
const closeDeleteBtn = document.getElementById('close-dashboard-delete');
const cancelDeleteBtn = document.getElementById('cancel-dashboard-delete');
const confirmDeleteBtn = document.getElementById('confirm-dashboard-delete');
const deleteCopyEl = document.getElementById('dashboard-delete-copy');
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panels = {
  listings: document.getElementById('panel-listings'),
  incoming: document.getElementById('panel-incoming'),
  outgoing: document.getElementById('panel-outgoing'),
};

let currentUser = null;
let pendingDeleteId = '';

const deleteModal = bindModal({
  backdrop: deleteBackdrop,
  closeBtn: closeDeleteBtn,
  onClose: () => {
    pendingDeleteId = '';
  },
});

cancelDeleteBtn.addEventListener('click', () => deleteModal.close());

confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDeleteId) return;
  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = 'Memadam...';
  try {
    await apiRequest(`/api/items/${encodeURIComponent(pendingDeleteId)}`, { method: 'DELETE' });
    deleteModal.close();
    showToast('Iklan berjaya dipadam.');
    await loadAllPanels();
  } catch (err) {
    deleteModal.close();
    showToast(err.message || 'Gagal memadam iklan.');
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = 'Ya, Padam Iklan';
  }
});

function activateTab(selectedTab) {
  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    const panelId = tab.getAttribute('aria-controls');
    const panel = document.getElementById(panelId);
    if (panel) panel.hidden = !isSelected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      const next = tabs[(index + 1) % tabs.length];
      activateTab(next);
      next.focus();
    } else if (event.key === 'ArrowLeft') {
      const prev = tabs[(index - 1 + tabs.length) % tabs.length];
      activateTab(prev);
      prev.focus();
    }
  });
});

function renderLoading(panel, label) {
  panel.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>${escapeHtml(label)}</h3>
      <p>Sila tunggu sebentar.</p>
    </div>
  `;
}

function renderListings(items) {
  if (!items.length) {
    panels.listings.innerHTML = `
      <div class="state-panel">
        <h3>Anda belum menyiarkan sebarang iklan</h3>
        <p>Mulakan perkongsian dengan mengiklankan barang terpakai yang masih elok di rumah anda.</p>
        <a class="btn btn-accent" href="/post.html">Iklankan Barang Percuma</a>
      </div>
    `;
    return;
  }

  panels.listings.innerHTML = `
    <div class="dashboard-list">
      ${items
        .map(
          (item) => `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  <span class="tag ${statusTagClass(item.status)}">${escapeHtml(item.status)}</span>
                  <span class="tag tag-category">${escapeHtml(item.category)}</span>
                  <span class="tag tag-category">${escapeHtml(item.area)}</span>
                </div>
                <h3><a href="/item.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h3>
                <p class="field-hint">Disiarkan pada ${escapeHtml(formatDateMalay(item.createdAt))}</p>
              </div>
              <div class="dashboard-row-actions">
                <label class="sr-only" for="status-${escapeHtml(item.id)}">Tukar status ${escapeHtml(item.title)}</label>
                <select class="inline-status-select" id="status-${escapeHtml(item.id)}" data-item-status="${escapeHtml(item.id)}">
                  <option value="Tersedia"${item.status === 'Tersedia' ? ' selected' : ''}>Tersedia</option>
                  <option value="Ditempah"${item.status === 'Ditempah' ? ' selected' : ''}>Ditempah</option>
                  <option value="Sudah Diambil"${item.status === 'Sudah Diambil' ? ' selected' : ''}>Sudah Diambil</option>
                </select>
                <a class="btn btn-secondary" href="/post.html?edit=${encodeURIComponent(item.id)}">Sunting</a>
                <button type="button" class="btn btn-danger" data-delete-item="${escapeHtml(item.id)}" data-delete-title="${escapeHtml(item.title)}">Padam</button>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;

  panels.listings.querySelectorAll('[data-item-status]').forEach((select) => {
    select.addEventListener('change', async () => {
      const id = select.getAttribute('data-item-status');
      const nextStatus = select.value;
      select.disabled = true;
      try {
        await apiRequest(`/api/items/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify({ status: nextStatus }),
        });
        showToast(`Status iklan dikemas kini kepada ${nextStatus}.`);
        await loadAllPanels();
      } catch (err) {
        showToast(err.message || 'Gagal mengemas kini status.');
      } finally {
        select.disabled = false;
      }
    });
  });

  panels.listings.querySelectorAll('[data-delete-item]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      pendingDeleteId = btn.getAttribute('data-delete-item') || '';
      const itemTitle = btn.getAttribute('data-delete-title') || 'iklan ini';
      deleteCopyEl.textContent = `Iklan "${itemTitle}" bersama gambar dan semua permohonan berkaitan akan dipadamkan secara kekal.`;
      deleteModal.open(event.currentTarget);
    });
  });
}

function renderIncoming(requests) {
  if (!requests.length) {
    panels.incoming.innerHTML = `
      <div class="state-panel">
        <h3>Tiada permohonan masuk buat masa ini</h3>
        <p>Apabila ahli komuniti memohon untuk mengambil barang anda, maklumat hubungan dan nota mereka akan dipaparkan di sini.</p>
      </div>
    `;
    return;
  }

  panels.incoming.innerHTML = `
    <div class="dashboard-list">
      ${requests
        .map(
          (req) => `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  <span class="tag ${requestStatusTagClass(req.status)}">${escapeHtml(req.status)}</span>
                  <span class="tag tag-category">${escapeHtml(formatDateMalay(req.createdAt))}</span>
                </div>
                <h3>
                  <a href="/item.html?id=${encodeURIComponent(req.itemId)}">${escapeHtml(req.itemTitle)}</a>
                </h3>
                <p><strong>Pemohon:</strong> ${escapeHtml(req.requesterName)}${
                  req.status === 'Diterima' && req.contactInfo
                    ? ` (${escapeHtml(req.contactInfo)})`
                    : ''
                }</p>
                <p class="field-hint">${escapeHtml(req.message)}</p>
              </div>
              <div class="dashboard-row-actions">
                ${
                  req.status === 'Menunggu'
                    ? `<button type="button" class="btn btn-primary" data-decide-request="${escapeHtml(req.id)}" data-decision="Diterima">Terima</button>
                       <button type="button" class="btn btn-secondary" data-decide-request="${escapeHtml(req.id)}" data-decision="Ditolak">Tolak</button>`
                    : `<span class="field-hint">Keputusan: ${escapeHtml(req.status)}</span>`
                }
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;

  panels.incoming.querySelectorAll('[data-decide-request]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-decide-request');
      const decision = btn.getAttribute('data-decision');
      btn.disabled = true;
      try {
        await apiRequest(`/api/requests/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: decision }),
        });
        showToast(
          decision === 'Diterima'
            ? 'Permohonan diterima dan status barang ditukar kepada Ditempah.'
            : 'Permohonan ditolak.'
        );
        await loadAllPanels();
      } catch (err) {
        showToast(err.message || 'Gagal mengemas kini permohonan.');
        btn.disabled = false;
      }
    });
  });
}

function renderOutgoing(requests) {
  if (!requests.length) {
    panels.outgoing.innerHTML = `
      <div class="state-panel">
        <h3>Anda belum memohon sebarang barang</h3>
        <p>Layari katalog untuk mencari barangan terpakai percuma di kawasan anda.</p>
        <a class="btn btn-primary" href="/index.html">Layari Katalog</a>
      </div>
    `;
    return;
  }

  panels.outgoing.innerHTML = `
    <div class="dashboard-list">
      ${requests
        .map(
          (req) => `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  <span class="tag ${requestStatusTagClass(req.status)}">${escapeHtml(req.status)}</span>
                  <span class="tag tag-category">${escapeHtml(formatDateMalay(req.createdAt))}</span>
                </div>
                <h3>
                  <a href="/item.html?id=${encodeURIComponent(req.itemId)}">${escapeHtml(req.itemTitle)}</a>
                </h3>
                <p class="field-hint">Disumbangkan oleh ${escapeHtml(req.ownerName)}. Nota anda: ${escapeHtml(req.message)}</p>
                ${
                  req.status === 'Diterima'
                    ? `<p class="field-hint"><strong>Hubungi Penyumbang:</strong> ${escapeHtml(req.ownerPhone || req.ownerEmail || 'Sila semak butiran barang')}</p>`
                    : ''
                }
              </div>
              <div class="dashboard-row-actions">
                <a class="btn btn-secondary" href="/item.html?id=${encodeURIComponent(req.itemId)}">${
                  req.status === 'Diterima' ? 'Lihat Hubungan' : 'Lihat Barang'
                }</a>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

async function loadAllPanels() {
  renderLoading(panels.listings, 'Memuatkan iklan anda');
  renderLoading(panels.incoming, 'Memuatkan permohonan masuk');
  renderLoading(panels.outgoing, 'Memuatkan permohonan anda');

  try {
    const [listingsRes, incomingRes, outgoingRes] = await Promise.all([
      apiRequest(`/api/items?ownerId=${encodeURIComponent(currentUser.uid)}`),
      apiRequest('/api/requests/incoming'),
      apiRequest('/api/requests/outgoing'),
    ]);

    renderListings(listingsRes.items || []);
    renderIncoming(incomingRes.requests || []);
    renderOutgoing(outgoingRes.requests || []);
  } catch (err) {
    const errorMarkup = `
      <div class="state-panel" role="alert">
        <h3>Data gagal dimuatkan</h3>
        <p>${escapeHtml(err.message || 'Tidak dapat memuatkan data akaun anda.')}</p>
        <button type="button" class="btn btn-primary" data-retry-dashboard>Cuba Muat Semula</button>
      </div>
    `;
    panels.listings.innerHTML = errorMarkup;
    panels.incoming.innerHTML = errorMarkup;
    panels.outgoing.innerHTML = errorMarkup;
    workspaceEl.querySelectorAll('[data-retry-dashboard]').forEach((btn) => {
      btn.addEventListener('click', loadAllPanels);
    });
  }
}

async function init() {
  currentUser = await initShell('dashboard');
  if (!currentUser) {
    const nextUrl = encodeURIComponent('/dashboard.html');
    gateEl.innerHTML = `
      <div class="state-panel">
        <h3>Log masuk untuk mengurus iklan anda</h3>
        <p>Halaman ini memaparkan iklan barangan yang anda siarkan serta permohonan ambil barang daripada ahli komuniti.</p>
        <a class="btn btn-primary" href="/auth.html?next=${nextUrl}">Log Masuk atau Daftar Akaun</a>
      </div>
    `;
    return;
  }

  workspaceEl.hidden = false;
  await loadAllPanels();
}

init();
