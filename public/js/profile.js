import { apiRequest, logoutAccount, updateProfile } from './api.js';
import { bindModal, escapeHtml, formatDateMalay, initShell, showToast, statusTagClass } from './ui.js';

const gateEl = document.getElementById('profile-gate');
const workspaceEl = document.getElementById('profile-workspace');
const backLinkEl = document.getElementById('profile-back-link');
const headingEl = document.getElementById('profile-page-heading');
const subtitleEl = document.getElementById('profile-page-subtitle');
const summaryEl = document.getElementById('profile-summary');

const editModalBackdrop = document.getElementById('profile-edit-modal');
const closeEditBtn = document.getElementById('close-profile-edit');
const cancelEditBtn = document.getElementById('cancel-profile-edit');
const formEl = document.getElementById('profile-form');
const errorBox = document.getElementById('profile-error');
const avatarInput = document.getElementById('profile-avatar-input');
const avatarPreviewEl = document.getElementById('avatar-preview-circle');
const removeAvatarBtn = document.getElementById('remove-avatar-btn');
const nameInput = document.getElementById('profile-name');
const areaInput = document.getElementById('profile-area');
const phoneInput = document.getElementById('profile-phone');
const bioInput = document.getElementById('profile-bio');
const saveBtn = document.getElementById('profile-save-btn');

const itemsSectionEl = document.getElementById('profile-items-section');
const itemsHeadingEl = document.getElementById('profile-items-heading');
const itemsGridEl = document.getElementById('profile-items-grid');

let activeProfile = null;
let myItemsCache = [];
let removeAvatarFlag = false;
let previewObjectUrl = '';

const editModal = bindModal({
  backdrop: editModalBackdrop,
  closeBtn: closeEditBtn,
  onClose: () => {
    errorBox.hidden = true;
    errorBox.textContent = '';
  },
});

cancelEditBtn.addEventListener('click', () => editModal.close());

function userInitial(name) {
  const trimmed = (name || 'P').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : 'P';
}

function renderAvatarContent(profile, size = 88) {
  if (profile.avatarUrl) {
    return `<img src="${escapeHtml(profile.avatarUrl)}" alt="Gambar profil ${escapeHtml(profile.name)}" width="${size}" height="${size}">`;
  }
  return escapeHtml(userInitial(profile.name));
}

function syncAvatarPreview(url, name) {
  if (url) {
    avatarPreviewEl.innerHTML = `<img src="${escapeHtml(url)}" alt="Pratonton gambar profil" width="68" height="68">`;
    removeAvatarBtn.hidden = false;
  } else {
    avatarPreviewEl.textContent = userInitial(name);
    removeAvatarBtn.hidden = true;
  }
}

function renderSummary(profile, items, isOwnProfile) {
  const totalCount = items.length;
  const availableCount = items.filter((item) => item.status === 'Tersedia').length;
  const takenCount = items.filter((item) => item.status === 'Sudah Diambil').length;

  summaryEl.innerHTML = `
    <div class="profile-cover" aria-hidden="true"></div>
    <div class="profile-card-body">
      <div class="profile-top-row">
        <div class="profile-avatar-xl">${renderAvatarContent(profile, 88)}</div>
        ${
          isOwnProfile
            ? `<button type="button" class="btn btn-primary" id="open-profile-edit-btn">Kemas Kini Profil</button>`
            : ''
        }
      </div>

      <div class="profile-header-text">
        <h2>${escapeHtml(profile.name)}</h2>
        <p class="field-hint">${escapeHtml(profile.area || 'Kawasan belum dinyatakan')}</p>
      </div>

      ${
        profile.bio
          ? `<p class="profile-bio">${escapeHtml(profile.bio)}</p>`
          : `<p class="field-hint">Belum ada bio ringkas.</p>`
      }

      <div class="profile-stats-bar">
        <div>
          <div class="profile-stat-value">${totalCount}</div>
          <div class="profile-stat-label">Jumlah Sumbangan</div>
        </div>
        <div>
          <div class="profile-stat-value">${availableCount}</div>
          <div class="profile-stat-label">Masih Tersedia</div>
        </div>
        <div>
          <div class="profile-stat-value">${takenCount}</div>
          <div class="profile-stat-label">Sudah Diambil</div>
        </div>
      </div>

      <dl class="profile-meta-list">
        ${
          isOwnProfile && profile.email
            ? `<div><dt>E-mel akaun</dt><dd>${escapeHtml(profile.email)}</dd></div>`
            : ''
        }
        ${
          isOwnProfile
            ? `<div><dt>Nombor telefon / WhatsApp</dt><dd>${escapeHtml(profile.phone || 'Belum diisi')}</dd></div>`
            : ''
        }
        <div>
          <dt>Menyertai sejak</dt>
          <dd>${escapeHtml(formatDateMalay(profile.createdAt) || 'Baharu')}</dd>
        </div>
      </dl>

      ${
        isOwnProfile
          ? `<div class="action-row">
               ${profile.role === 'admin' ? '<a class="btn btn-secondary" href="/admin.html">Panel Admin</a>' : '<a class="btn btn-secondary" href="/post.html">Mula Menderma</a>'}
               <a class="btn btn-secondary" href="/profile.html?uid=${encodeURIComponent(profile.uid)}">Lihat Profil Awam</a>
             </div>
             <div class="owner-controls">
               <button type="button" class="btn btn-danger" id="profile-logout-btn">Log Keluar</button>
             </div>`
          : ''
      }
    </div>
  `;

  const openEditBtn = summaryEl.querySelector('#open-profile-edit-btn');
  if (openEditBtn) {
    openEditBtn.addEventListener('click', (event) => {
      nameInput.value = activeProfile.name || '';
      areaInput.value = activeProfile.area || '';
      phoneInput.value = activeProfile.phone || '';
      bioInput.value = activeProfile.bio || '';
      avatarInput.value = '';
      removeAvatarFlag = false;
      syncAvatarPreview(activeProfile.avatarUrl, activeProfile.name);
      editModal.open(event.currentTarget);
    });
  }

  const logoutBtn = summaryEl.querySelector('#profile-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logoutAccount();
      window.location.href = '/index.html';
    });
  }
}

function renderUserItems(items, ownerName) {
  itemsHeadingEl.textContent = `Sumbangan Oleh ${ownerName}`;
  if (!items.length) {
    itemsGridEl.innerHTML = `
      <div class="state-panel">
        <h3>Belum ada sumbangan disiarkan</h3>
        <p>${escapeHtml(ownerName)} belum menyiarkan sebarang iklan barangan terpakai lagi.</p>
      </div>
    `;
    return;
  }

  itemsGridEl.innerHTML = `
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
                <p class="field-hint">${escapeHtml(item.condition)} · ${escapeHtml(formatDateMalay(item.createdAt))}</p>
              </div>
              <div class="dashboard-row-actions">
                <a class="btn btn-secondary" href="/item.html?id=${encodeURIComponent(item.id)}">Lihat Barang</a>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

avatarInput.addEventListener('change', () => {
  errorBox.hidden = true;
  const file = avatarInput.files?.[0];
  if (!file) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    errorBox.textContent = 'Format gambar tidak disokong. Sila pilih fail JPG, PNG, atau WebP.';
    errorBox.hidden = false;
    avatarInput.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    errorBox.textContent = 'Saiz gambar melebihi had 5MB. Sila pilih gambar yang lebih kecil.';
    errorBox.hidden = false;
    avatarInput.value = '';
    return;
  }

  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl = URL.createObjectURL(file);
  removeAvatarFlag = false;
  syncAvatarPreview(previewObjectUrl, nameInput.value);
});

removeAvatarBtn.addEventListener('click', () => {
  avatarInput.value = '';
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = '';
  }
  removeAvatarFlag = true;
  syncAvatarPreview('', nameInput.value);
});

formEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.hidden = true;

  const name = nameInput.value.trim();
  const area = areaInput.value.trim();
  const phone = phoneInput.value.trim();
  const bio = bioInput.value.trim();

  if (name.length < 2) {
    errorBox.textContent = 'Nama penuh mesti sekurang-kurangnya 2 aksara.';
    errorBox.hidden = false;
    nameInput.focus();
    return;
  }

  const formData = new FormData();
  formData.append('name', name);
  formData.append('area', area);
  formData.append('phone', phone);
  formData.append('bio', bio);
  if (avatarInput.files?.[0]) {
    formData.append('image', avatarInput.files[0]);
  }
  if (removeAvatarFlag) {
    formData.append('removeAvatar', 'true');
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Menyimpan...';

  try {
    const updated = await updateProfile(formData);
    activeProfile = { ...activeProfile, ...updated };
    renderSummary(activeProfile, myItemsCache, true);
    editModal.close();
    showToast('Profil berjaya dikemas kini.');
    await initShell('profile');
  } catch (err) {
    errorBox.textContent = err.message || 'Gagal mengemas kini profil.';
    errorBox.hidden = false;
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Simpan Profil';
  }
});

async function loadPublicProfile(uid) {
  gateEl.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>Memuatkan profil pengguna</h3>
      <p>Sila tunggu sebentar.</p>
    </div>
  `;

  try {
    const { profile, items } = await apiRequest(`/api/auth/users/${encodeURIComponent(uid)}`);
    gateEl.innerHTML = '';
    headingEl.textContent = `Profil ${profile.name}`;
    subtitleEl.textContent = 'Profil awam penyumbang komuniti ShareCycle.';
    document.title = `Profil ${profile.name} | ShareCycle`;

    renderSummary(profile, items || [], false);
    renderUserItems(items || [], profile.name);
    itemsSectionEl.hidden = false;
    workspaceEl.hidden = false;
  } catch (err) {
    gateEl.innerHTML = `
      <div class="state-panel" role="alert">
        <h3>Profil tidak ditemui</h3>
        <p>${escapeHtml(err.message || 'Pengguna ini tidak wujud atau telah dipadam.')}</p>
        <a class="btn btn-secondary" href="/index.html">Kembali ke Laman Utama</a>
      </div>
    `;
  }
}

async function loadOwnProfile(currentUser) {
  activeProfile = currentUser;
  headingEl.textContent = 'Profil Saya';
  subtitleEl.textContent = 'Lihat maklumat diri, gambar profil, dan rekod sumbangan komuniti anda.';
  document.title = 'Profil Saya | ShareCycle';

  if (currentUser.role === 'admin' && backLinkEl) {
    backLinkEl.href = '/admin.html';
    backLinkEl.textContent = 'Kembali ke Panel Admin';
  }

  try {
    const res = await apiRequest(`/api/items?ownerId=${encodeURIComponent(currentUser.uid)}`);
    myItemsCache = res.items || [];
  } catch {
    myItemsCache = [];
  }

  renderSummary(activeProfile, myItemsCache, true);
  workspaceEl.hidden = false;
}

async function init() {
  const requestedUid = new URLSearchParams(window.location.search).get('uid') || '';
  const currentUser = await initShell(requestedUid ? '' : 'profile');

  if (requestedUid) {
    await loadPublicProfile(requestedUid);
    return;
  }

  if (!currentUser) {
    const nextUrl = encodeURIComponent('/profile.html');
    gateEl.innerHTML = `
      <div class="state-panel">
        <h3>Log masuk untuk melihat profil anda</h3>
        <p>Sila log masuk atau daftar akaun ShareCycle untuk mengurus maklumat profil anda.</p>
        <a class="btn btn-primary" href="/auth.html?next=${nextUrl}">Log Masuk atau Daftar Akaun</a>
      </div>
    `;
    return;
  }

  await loadOwnProfile(currentUser);
}

init();
