import { apiRequest } from './api.js';
import { escapeHtml, initShell, showToast } from './ui.js';

const gateEl = document.getElementById('post-gate');
const formCard = document.getElementById('post-form-card');
const headingEl = document.getElementById('post-heading');
const subtitleEl = document.getElementById('post-subtitle');
const form = document.getElementById('item-form');
const errorBox = document.getElementById('post-form-error');
const saveBtn = document.getElementById('save-item-btn');

const titleInput = document.getElementById('item-title');
const categorySelect = document.getElementById('item-category');
const conditionSelect = document.getElementById('item-condition');
const areaInput = document.getElementById('item-area');
const pickupInput = document.getElementById('item-pickup');
const descInput = document.getElementById('item-description');
const imageInput = document.getElementById('item-image');
const previewBox = document.getElementById('image-preview-box');
const previewImg = document.getElementById('image-preview');
const removeImageWrap = document.getElementById('remove-image-wrap');
const removeImageBtn = document.getElementById('remove-image-btn');

let editId = '';
let removeExistingImage = false;
let previewObjectUrl = '';

function showFormError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearFormError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
}

imageInput.addEventListener('change', () => {
  clearFormError();
  const file = imageInput.files?.[0];
  if (!file) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    showFormError('Format gambar tidak disokong. Sila pilih fail JPG, PNG, atau WebP.');
    imageInput.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showFormError('Saiz gambar melebihi had 5MB. Sila pilih gambar yang lebih kecil.');
    imageInput.value = '';
    return;
  }

  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl = URL.createObjectURL(file);
  previewImg.src = previewObjectUrl;
  previewBox.hidden = false;
  removeImageWrap.hidden = false;
  removeExistingImage = false;
});

removeImageBtn.addEventListener('click', () => {
  imageInput.value = '';
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = '';
  }
  previewImg.src = '';
  previewBox.hidden = true;
  removeImageWrap.hidden = true;
  removeExistingImage = true;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFormError();

  const title = titleInput.value.trim();
  const category = categorySelect.value;
  const condition = conditionSelect.value;
  const area = areaInput.value.trim();
  const pickupNotes = pickupInput.value.trim();
  const description = descInput.value.trim();

  if (title.length < 3) {
    showFormError('Nama barang mesti sekurang-kurangnya 3 aksara.');
    titleInput.focus();
    return;
  }
  if (!category) {
    showFormError('Sila pilih kategori barang.');
    categorySelect.focus();
    return;
  }
  if (!condition) {
    showFormError('Sila pilih tahap keadaan barang.');
    conditionSelect.focus();
    return;
  }
  if (area.length < 2) {
    showFormError('Sila nyatakan kawasan pengambilan barang.');
    areaInput.focus();
    return;
  }
  if (description.length < 10) {
    showFormError('Penerangan barang mesti sekurang-kurangnya 10 aksara.');
    descInput.focus();
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('category', category);
  formData.append('condition', condition);
  formData.append('area', area);
  formData.append('pickupNotes', pickupNotes);
  formData.append('description', description);
  if (imageInput.files?.[0]) {
    formData.append('image', imageInput.files[0]);
  }
  if (editId && removeExistingImage) {
    formData.append('removeImage', 'true');
  }

  saveBtn.disabled = true;
  saveBtn.textContent = editId ? 'Menyimpan...' : 'Menyiarkan...';

  try {
    const endpoint = editId ? `/api/items/${encodeURIComponent(editId)}` : '/api/items';
    const method = editId ? 'PUT' : 'POST';
    const { item } = await apiRequest(endpoint, { method, body: formData });
    showToast(editId ? 'Perubahan iklan disimpan.' : 'Iklan berjaya disiarkan.');
    window.location.href = `/item.html?id=${encodeURIComponent(item.id)}`;
  } catch (err) {
    showFormError(err.message || 'Gagal menyimpan iklan. Sila cuba lagi.');
    saveBtn.disabled = false;
    saveBtn.textContent = editId ? 'Simpan Perubahan' : 'Siarkan Iklan Percuma';
  }
});

async function loadExistingItem(id, currentUser) {
  gateEl.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>Memuatkan butiran iklan untuk disunting</h3>
      <p>Sila tunggu sebentar.</p>
    </div>
  `;

  try {
    const { item } = await apiRequest(`/api/items/${encodeURIComponent(id)}`);
    if (item.ownerId !== currentUser.uid) {
      gateEl.innerHTML = `
        <div class="state-panel" role="alert">
          <h3>Akses tidak dibenarkan</h3>
          <p>Hanya pemilik asal iklan ini boleh menyunting butirannya.</p>
          <a class="btn btn-secondary" href="/index.html">Kembali ke Katalog</a>
        </div>
      `;
      return;
    }

    gateEl.innerHTML = '';
    headingEl.textContent = 'Sunting Iklan Barang';
    subtitleEl.textContent = 'Kemas kini maklumat atau gambar barangan terpakai yang anda kongsikan.';
    document.title = `Sunting ${item.title} | ShareCycle`;
    saveBtn.textContent = 'Simpan Perubahan';

    titleInput.value = item.title;
    categorySelect.value = item.category;
    conditionSelect.value = item.condition;
    areaInput.value = item.area;
    pickupInput.value = item.pickupNotes || '';
    descInput.value = item.description;

    if (item.imageUrl) {
      previewImg.src = item.imageUrl;
      previewBox.hidden = false;
      removeImageWrap.hidden = false;
    }

    formCard.hidden = false;
  } catch (err) {
    gateEl.innerHTML = `
      <div class="state-panel" role="alert">
        <h3>Iklan tidak ditemui</h3>
        <p>${escapeHtml(err.message || 'Tidak dapat memuatkan iklan untuk disunting.')}</p>
        <a class="btn btn-secondary" href="/dashboard.html">Kembali ke Iklan Saya</a>
      </div>
    `;
  }
}

async function init() {
  const user = await initShell('post');
  if (!user) {
    const nextUrl = encodeURIComponent(window.location.pathname + window.location.search);
    gateEl.innerHTML = `
      <div class="state-panel">
        <h3>Log masuk diperlukan untuk menyiarkan iklan</h3>
        <p>Sila log masuk atau daftar akaun percuma terlebih dahulu supaya penerima dapat menghubungi anda bagi urusan pengambilan barang.</p>
        <a class="btn btn-primary" href="/auth.html?next=${nextUrl}">Log Masuk atau Daftar Akaun</a>
      </div>
    `;
    return;
  }

  editId = new URLSearchParams(window.location.search).get('edit') || '';
  if (editId) {
    await loadExistingItem(editId, user);
    return;
  }

  if (user.area && !areaInput.value) {
    areaInput.value = user.area;
  }
  formCard.hidden = false;
}

init();
