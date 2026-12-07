import { apiRequest } from './api.js';
import { bindModal, escapeHtml, formatDateMalay, initShell, showToast, statusTagClass } from './ui.js';

const container = document.getElementById('item-detail-container');
const pageHeading = document.getElementById('item-page-heading');

const requestModalBackdrop = document.getElementById('request-modal');
const closeRequestModalBtn = document.getElementById('close-request-modal');
const cancelRequestBtn = document.getElementById('cancel-request-btn');
const requestForm = document.getElementById('request-form');
const requestContactInput = document.getElementById('request-contact');
const requestMessageInput = document.getElementById('request-message');
const requestErrorBox = document.getElementById('request-form-error');
const submitRequestBtn = document.getElementById('submit-request-btn');

const deleteModalBackdrop = document.getElementById('delete-modal');
const closeDeleteModalBtn = document.getElementById('close-delete-modal');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

const lightboxModalBackdrop = document.getElementById('image-lightbox-modal');
const closeLightboxBtn = document.getElementById('close-lightbox-modal');
const lightboxImg = document.getElementById('lightbox-image');
const lightboxTitle = document.getElementById('lightbox-title');

const donorContactBackdrop = document.getElementById('donor-contact-modal');
const closeDonorContactBtn = document.getElementById('close-donor-contact-modal');
const donorContactBody = document.getElementById('donor-contact-body');

let currentUser = null;
let currentItem = null;
let userItemRequest = null;
let currentOwnerContact = null;

const requestModal = bindModal({
  backdrop: requestModalBackdrop,
  closeBtn: closeRequestModalBtn,
  onClose: () => {
    requestErrorBox.hidden = true;
    requestErrorBox.textContent = '';
  },
});

const deleteModal = bindModal({
  backdrop: deleteModalBackdrop,
  closeBtn: closeDeleteModalBtn,
});

const lightboxModal = bindModal({
  backdrop: lightboxModalBackdrop,
  closeBtn: closeLightboxBtn,
});

const donorContactModal = bindModal({
  backdrop: donorContactBackdrop,
  closeBtn: closeDonorContactBtn,
});

function formatWhatsAppUrl(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `https://wa.me/6${digits}`;
  if (digits.startsWith('60')) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}`;
}

cancelRequestBtn.addEventListener('click', () => requestModal.close());
cancelDeleteBtn.addEventListener('click', () => deleteModal.close());

function getItemId() {
  return new URLSearchParams(window.location.search).get('id') || '';
}

function renderLoading() {
  container.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>Memuatkan butiran barang</h3>
      <p>Sila tunggu sebentar sementara maklumat iklan diambil.</p>
    </div>
  `;
}

function renderError(title, message) {
  container.innerHTML = `
    <div class="state-panel" role="alert">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
      <a class="btn btn-secondary" href="/index.html">Kembali ke Katalog</a>
    </div>
  `;
}

function renderItem(item) {
  currentItem = item;
  pageHeading.textContent = item.title;
  document.title = `${item.title} | ShareCycle`;

  const isOwner = Boolean(currentUser && currentUser.uid === item.ownerId);
  const mediaMarkup = item.imageUrl
    ? `<button type="button" class="detail-photo-btn" id="open-lightbox-btn" aria-label="Besarkan gambar ${escapeHtml(item.title)}">
         <img src="${escapeHtml(item.imageUrl)}" alt="Gambar ${escapeHtml(item.title)}" width="800" height="600" fetchpriority="high">
       </button>`
    : `<div class="item-placeholder">
         <span>Tiada gambar dimuat naik oleh penyumbang</span>
         <span>${escapeHtml(item.category)}</span>
       </div>`;

  let actionBlock = '';
  if (isOwner) {
    actionBlock = `
      <div class="owner-controls">
        <div class="field">
          <label for="owner-status-select">Kemas kini status barang</label>
          <select class="field-select" id="owner-status-select">
            <option value="Tersedia"${item.status === 'Tersedia' ? ' selected' : ''}>Tersedia</option>
            <option value="Ditempah"${item.status === 'Ditempah' ? ' selected' : ''}>Ditempah</option>
            <option value="Sudah Diambil"${item.status === 'Sudah Diambil' ? ' selected' : ''}>Sudah Diambil</option>
          </select>
        </div>
        <div class="action-row">
          <a class="btn btn-primary" href="/post.html?edit=${encodeURIComponent(item.id)}">Sunting Iklan</a>
          <a class="btn btn-secondary" href="/dashboard.html">Lihat Permohonan Masuk</a>
          <button type="button" class="btn btn-danger" id="open-delete-btn">Padam Iklan</button>
        </div>
      </div>
    `;
  } else if (userItemRequest?.status === 'Diterima') {
    actionBlock = `
      <div class="alert alert-success" role="status">
        Permohonan anda untuk barang ini telah diluluskan. Sila hubungi penyumbang untuk urusan pengambilan.
      </div>
      ${
        currentOwnerContact
          ? `<div class="action-row">
               <button type="button" class="btn btn-primary" id="open-donor-contact-btn">Lihat No. Telefon Penyumbang</button>
             </div>`
          : ''
      }
    `;
  } else if (item.status === 'Sudah Diambil') {
    actionBlock = `
      <div class="alert alert-success" role="status">
        Barang ini telah pun diambil oleh penerima dalam komuniti.
      </div>
    `;
  } else if (item.status === 'Ditempah') {
    actionBlock = `
      <div class="alert alert-success" role="status">
        Barang ini telah ditempah dan sedang dalam urusan pengambilan.
      </div>
    `;
  } else if (userItemRequest?.status === 'Menunggu') {
    actionBlock = `
      <div class="alert alert-success" role="status">
        Permohonan anda telah dihantar dan sedang menunggu kelulusan penyumbang. <a href="/dashboard.html">Semak di Iklan Saya</a>.
      </div>
    `;
  } else if (!currentUser) {
    const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
    actionBlock = `
      <div class="action-row">
        <a class="btn btn-accent" href="/auth.html?next=${returnUrl}">Log Masuk untuk Mohon Ambil Barang</a>
      </div>
    `;
  } else {
    actionBlock = `
      <div class="action-row">
        <button type="button" class="btn btn-accent" id="open-request-btn">Mohon Ambil Barang</button>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="detail-layout">
      <div class="detail-photo">${mediaMarkup}</div>

      <section class="detail-panel" aria-label="Maklumat barangan">
        <div class="item-tags">
          <span class="tag ${statusTagClass(item.status)}" id="detail-status-tag">${escapeHtml(item.status)}</span>
          <span class="tag tag-category">${escapeHtml(item.category)}</span>
          <span class="tag tag-category">Percuma</span>
        </div>

        <p class="detail-description">${escapeHtml(item.description)}</p>

        <dl class="detail-specs">
          <div>
            <dt>Keadaan barang</dt>
            <dd>${escapeHtml(item.condition)}</dd>
          </div>
          <div>
            <dt>Kawasan pengambilan</dt>
            <dd>${escapeHtml(item.area)}</dd>
          </div>
          <div>
            <dt>Disumbangkan oleh</dt>
            <dd><a href="/profile.html?uid=${encodeURIComponent(item.ownerId)}">${escapeHtml(item.ownerName)}</a></dd>
          </div>
          <div>
            <dt>Tarikh disiarkan</dt>
            <dd>${escapeHtml(formatDateMalay(item.createdAt))}</dd>
          </div>
          ${
            item.pickupNotes
              ? `<div>
                   <dt>Nota pengambilan</dt>
                   <dd>${escapeHtml(item.pickupNotes)}</dd>
                 </div>`
              : ''
          }
        </dl>

        ${actionBlock}
      </section>
    </div>
  `;

  const openRequestBtn = document.getElementById('open-request-btn');
  if (openRequestBtn) {
    openRequestBtn.addEventListener('click', (event) => {
      if (currentUser?.phone && !requestContactInput.value) {
        requestContactInput.value = currentUser.phone;
      } else if (currentUser?.email && !requestContactInput.value) {
        requestContactInput.value = currentUser.email;
      }
      requestModal.open(event.currentTarget);
    });
  }

  const statusSelect = document.getElementById('owner-status-select');
  if (statusSelect) {
    statusSelect.addEventListener('change', async () => {
      const nextStatus = statusSelect.value;
      statusSelect.disabled = true;
      try {
        const { item: updated } = await apiRequest(`/api/items/${encodeURIComponent(item.id)}`, {
          method: 'PUT',
          body: JSON.stringify({ status: nextStatus }),
        });
        renderItem(updated);
        showToast(`Status dikemas kini kepada ${updated.status}.`);
      } catch (err) {
        showToast(err.message || 'Gagal mengemas kini status.');
        statusSelect.value = item.status;
      } finally {
        statusSelect.disabled = false;
      }
    });
  }

  const openDeleteBtn = document.getElementById('open-delete-btn');
  if (openDeleteBtn) {
    openDeleteBtn.addEventListener('click', (event) => {
      deleteModal.open(event.currentTarget);
    });
  }

  const openLightboxBtn = document.getElementById('open-lightbox-btn');
  if (openLightboxBtn) {
    openLightboxBtn.addEventListener('click', (event) => {
      lightboxTitle.textContent = item.title;
      lightboxImg.src = item.imageUrl;
      lightboxImg.alt = `Gambar penuh ${item.title}`;
      lightboxModal.open(event.currentTarget);
    });
  }

  const openDonorContactBtn = document.getElementById('open-donor-contact-btn');
  if (openDonorContactBtn && currentOwnerContact) {
    openDonorContactBtn.addEventListener('click', (event) => {
      const waUrl = formatWhatsAppUrl(currentOwnerContact.phone);
      donorContactBody.innerHTML = `
        <div class="form-stack">
          <p class="field-hint">Maklumat ini hanya dipaparkan kepada anda kerana permohonan anda telah diluluskan oleh penyumbang.</p>
          <dl class="detail-specs" style="padding-block: 0.75rem;">
            <div>
              <dt>Nama penyumbang</dt>
              <dd>${escapeHtml(currentOwnerContact.name)}</dd>
            </div>
            <div>
              <dt>Nombor telefon / WhatsApp</dt>
              <dd>${escapeHtml(currentOwnerContact.phone || 'Belum diisi oleh penyumbang')}</dd>
            </div>
            <div>
              <dt>E-mel penyumbang</dt>
              <dd>${escapeHtml(currentOwnerContact.email || 'Tiada')}</dd>
            </div>
            <div>
              <dt>Kawasan pengambilan</dt>
              <dd>${escapeHtml(item.area)}</dd>
            </div>
          </dl>
          ${
            waUrl
              ? `<div class="action-row">
                   <a class="btn btn-primary" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">Hubungi di WhatsApp</a>
                 </div>`
              : ''
          }
        </div>
      `;
      donorContactModal.open(event.currentTarget);
    });
  }
}

requestForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  requestErrorBox.hidden = true;
  requestErrorBox.textContent = '';

  const contactInfo = requestContactInput.value.trim();
  const message = requestMessageInput.value.trim();

  if (contactInfo.length < 5) {
    requestErrorBox.textContent = 'Sila masukkan nombor telefon, WhatsApp, atau e-mel yang sah.';
    requestErrorBox.hidden = false;
    requestContactInput.focus();
    return;
  }

  if (message.length < 5) {
    requestErrorBox.textContent = 'Sila tulis nota ringkas termasuk cadangan masa pengambilan.';
    requestErrorBox.hidden = false;
    requestMessageInput.focus();
    return;
  }

  submitRequestBtn.disabled = true;
  submitRequestBtn.textContent = 'Menghantar...';

  try {
    const res = await apiRequest(`/api/items/${encodeURIComponent(currentItem.id)}/requests`, {
      method: 'POST',
      body: JSON.stringify({ contactInfo, message }),
    });
    userItemRequest = res.request;
    requestForm.reset();
    requestModal.close();
    renderItem(currentItem);
    showToast('Permohonan anda telah dihantar kepada penyumbang.');
  } catch (err) {
    requestErrorBox.textContent = err.message || 'Gagal menghantar permohonan.';
    requestErrorBox.hidden = false;
  } finally {
    submitRequestBtn.disabled = false;
    submitRequestBtn.textContent = 'Hantar Permohonan';
  }
});

confirmDeleteBtn.addEventListener('click', async () => {
  if (!currentItem) return;
  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = 'Memadam...';

  try {
    await apiRequest(`/api/items/${encodeURIComponent(currentItem.id)}`, {
      method: 'DELETE',
    });
    window.location.href = '/dashboard.html';
  } catch (err) {
    deleteModal.close();
    showToast(err.message || 'Gagal memadam iklan.');
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = 'Ya, Padam Iklan';
  }
});

async function init() {
  currentUser = await initShell('');
  const id = getItemId();
  if (!id) {
    renderError('Iklan tidak dinyatakan', 'Pautan ini tidak mengandungi pengecam barang yang sah.');
    return;
  }

  renderLoading();
  try {
    const [{ item, ownerContact }, outgoingRes] = await Promise.all([
      apiRequest(`/api/items/${encodeURIComponent(id)}`),
      currentUser ? apiRequest('/api/requests/outgoing').catch(() => ({ requests: [] })) : Promise.resolve({ requests: [] }),
    ]);
    currentOwnerContact = ownerContact || null;
    userItemRequest = (outgoingRes.requests || []).find(
      (req) => req.itemId === item.id && req.status !== 'Ditolak'
    ) || null;
    renderItem(item);
  } catch (err) {
    renderError('Iklan tidak ditemui', err.message || 'Iklan mungkin telah dipadam oleh pemiliknya.');
  }
}

init();
