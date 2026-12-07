import { apiRequest, logoutAccount, updateProfile } from './api.js';
import { escapeHtml, formatDateMalay, initShell, showToast, statusTagClass } from './ui.js';

const gateEl = document.getElementById('profile-gate');
const workspaceEl = document.getElementById('profile-workspace');
const headingEl = document.getElementById('profile-page-heading');
const subtitleEl = document.getElementById('profile-page-subtitle');
const summaryEl = document.getElementById('profile-summary');

const editCardEl = document.getElementById('profile-edit-card');
const formEl = document.getElementById('profile-form');
const errorBox = document.getElementById('profile-error');
const successBox = document.getElementById('profile-success');
const nameInput = document.getElementById('profile-name');
const areaInput = document.getElementById('profile-area');
const phoneInput = document.getElementById('profile-phone');
const bioInput = document.getElementById('profile-bio');
const saveBtn = document.getElementById('profile-save-btn');

const itemsSectionEl = document.getElementById('profile-items-section');
const itemsHeadingEl = document.getElementById('profile-items-heading');
const itemsGridEl = document.getElementById('profile-items-grid');

function userInitial(name) {
  const trimmed = (name || 'P').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : 'P';
}

function renderSummary(profile, items, isOwnProfile) {
  const totalCount = items.length;
  const availableCount = items.filter((item) => item.status === 'Tersedia').length;
  const takenCount = items.filter((item) => item.status === 'Sudah Diambil').length;

  summaryEl.innerHTML = `
    <div class="profile-identity">
      <div class="profile-avatar-lg" aria-hidden="true">${escapeHtml(userInitial(profile.name))}</div>
      <div>
        <h2>${escapeHtml(profile.name)}</h2>
        <p class="field-hint">${escapeHtml(profile.area || 'Kawasan belum dinyatakan')}</p>
      </div>
    </div>

    ${
      profile.bio
        ? `<p class="profile-bio">${escapeHtml(profile.bio)}</p>`
        : `<p class="field-hint">Belum ada bio ringkas.</p>`
    }

    <dl class="profile-meta-list">
      ${
        isOwnProfile && profile.email
          ? `<div><dt>E-mel akaun</dt><dd>${escapeHtml(profile.email)}</dd></div>`
          : ''
      }
      <div>
        <dt>Menyertai sejak</dt>
        <dd>${escapeHtml(formatDateMalay(profile.createdAt) || 'Baharu')}</dd>
      </div>
      <div>
        <dt>Jumlah sumbangan</dt>
        <dd>${totalCount} iklan</dd>
      </div>
      <div>
        <dt>Masih tersedia</dt>
        <dd>${availableCount} barang</dd>
      </div>
      <div>
        <dt>Sudah diambil</dt>
        <dd>${takenCount} barang</dd>
      </div>
    </dl>

    ${
      isOwnProfile
        ? `<div class="action-row">
             <a class="btn btn-primary" href="/post.html">Mula Menderma</a>
             <a class="btn btn-secondary" href="/profile.html?uid=${encodeURIComponent(profile.uid)}">Lihat Profil Awam</a>
           </div>
           <div class="owner-controls">
             <button type="button" class="btn btn-danger" id="profile-logout-btn">Log Keluar</button>
           </div>`
        : ''
    }
  `;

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
  headingEl.textContent = 'Profil Saya';
  subtitleEl.textContent = 'Kemas kini maklumat diri anda supaya proses penyerahan barang lebih lancar.';
  document.title = 'Profil Saya | ShareCycle';

  nameInput.value = currentUser.name || '';
  areaInput.value = currentUser.area || '';
  phoneInput.value = currentUser.phone || '';
  bioInput.value = currentUser.bio || '';

  let myItems = [];
  try {
    const res = await apiRequest(`/api/items?ownerId=${encodeURIComponent(currentUser.uid)}`);
    myItems = res.items || [];
  } catch {
    myItems = [];
  }

  renderSummary(currentUser, myItems, true);
  editCardEl.hidden = false;
  workspaceEl.hidden = false;

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    successBox.hidden = true;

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

    saveBtn.disabled = true;
    saveBtn.textContent = 'Menyimpan...';

    try {
      const updated = await updateProfile({ name, area, phone, bio });
      renderSummary(updated, myItems, true);
      successBox.textContent = 'Profil anda berjaya dikemas kini.';
      successBox.hidden = false;
      showToast('Profil disimpan.');
      await initShell('profile');
    } catch (err) {
      errorBox.textContent = err.message || 'Gagal mengemas kini profil.';
      errorBox.hidden = false;
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Simpan Profil';
    }
  });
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
