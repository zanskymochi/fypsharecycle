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

const gateEl = document.getElementById('admin-gate');
const workspaceEl = document.getElementById('admin-workspace');
const countsEl = document.getElementById('admin-counts');
const overviewCardsEl = document.getElementById('admin-overview-cards');

const navCountItems = document.getElementById('nav-count-items');
const navCountRequests = document.getElementById('nav-count-requests');
const navCountMessages = document.getElementById('nav-count-messages');
const navCountUsers = document.getElementById('nav-count-users');
const navCountBlogs = document.getElementById('nav-count-blogs');

const filterItemsInput = document.getElementById('admin-filter-items');
const filterRequestsInput = document.getElementById('admin-filter-requests');
const filterMessagesInput = document.getElementById('admin-filter-messages');
const filterUsersInput = document.getElementById('admin-filter-users');

const listItemsEl = document.getElementById('admin-list-items');
const listRequestsEl = document.getElementById('admin-list-requests');
const listMessagesEl = document.getElementById('admin-list-messages');
const listUsersEl = document.getElementById('admin-list-users');
const listBlogsEl = document.getElementById('admin-list-blogs');
const newBlogBtn = document.getElementById('admin-new-blog-btn');

const tabs = Array.from(document.querySelectorAll('.admin-sidebar [role="tab"]'));

const deleteBackdrop = document.getElementById('admin-delete-modal');
const closeDeleteBtn = document.getElementById('close-admin-delete');
const cancelDeleteBtn = document.getElementById('cancel-admin-delete');
const confirmDeleteBtn = document.getElementById('confirm-admin-delete');
const deleteCopyEl = document.getElementById('admin-delete-copy');

const previewBackdrop = document.getElementById('site-preview-modal');
const closePreviewBtn = document.getElementById('close-site-preview');
const returnAdminBtn = document.getElementById('return-admin-btn');
const previewFrame = document.getElementById('site-preview-frame');

const blogModalBackdrop = document.getElementById('admin-blog-modal');
const closeBlogModalBtn = document.getElementById('close-admin-blog-modal');
const cancelBlogModalBtn = document.getElementById('cancel-admin-blog-modal');
const blogModalTitleEl = document.getElementById('admin-blog-modal-title');
const blogFormEl = document.getElementById('admin-blog-form');
const blogErrorEl = document.getElementById('admin-blog-error');
const blogTitleInput = document.getElementById('blog-title-input');
const blogLocationInput = document.getElementById('blog-location-input');
const blogDateInput = document.getElementById('blog-date-input');
const blogSummaryInput = document.getElementById('blog-summary-input');
const blogContentInput = document.getElementById('blog-content-input');
const blogImageInput = document.getElementById('blog-image-input');
const blogPreviewBox = document.getElementById('blog-image-preview-box');
const blogPreviewImg = document.getElementById('blog-image-preview');
const blogRemoveImageWrap = document.getElementById('blog-remove-image-wrap');
const blogRemoveImageBtn = document.getElementById('blog-remove-image-btn');
const blogSaveBtn = document.getElementById('admin-blog-save-btn');

let currentUser = null;
let state = { items: [], users: [], requests: [], messages: [], blogs: [] };
let pendingDelete = null;
let editingBlogId = '';
let removeBlogImageFlag = false;
let blogPreviewObjectUrl = '';

const deleteModal = bindModal({
  backdrop: deleteBackdrop,
  closeBtn: closeDeleteBtn,
  onClose: () => {
    pendingDelete = null;
  },
});

const previewModal = bindModal({
  backdrop: previewBackdrop,
  closeBtn: closePreviewBtn,
  onClose: () => {
    if (previewFrame) previewFrame.src = 'about:blank';
  },
});

if (returnAdminBtn) {
  returnAdminBtn.addEventListener('click', () => {
    previewModal.close();
    const overviewTab = document.getElementById('admin-tab-overview');
    if (overviewTab) activateTab(overviewTab);
  });
}

cancelDeleteBtn.addEventListener('click', () => deleteModal.close());

confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDelete) return;
  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = 'Memadam...';

  try {
    const endpoint =
      pendingDelete.type === 'item'
        ? `/api/admin/items/${encodeURIComponent(pendingDelete.id)}`
        : pendingDelete.type === 'blog'
        ? `/api/admin/blogs/${encodeURIComponent(pendingDelete.id)}`
        : `/api/admin/messages/${encodeURIComponent(pendingDelete.id)}`;
    await apiRequest(endpoint, { method: 'DELETE' });
    deleteModal.close();
    showToast(
      pendingDelete.type === 'item'
        ? 'Iklan telah dipadam.'
        : pendingDelete.type === 'blog'
        ? 'Artikel blog telah dipadam.'
        : 'Mesej telah dipadam.'
    );
    await loadOverview();
  } catch (err) {
    deleteModal.close();
    showToast(err.message || 'Gagal memadam rekod.');
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = 'Ya, Padam';
  }
});

function activateTab(selectedTab) {
  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (panel) panel.hidden = !isSelected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = tabs[(index + 1) % tabs.length];
      activateTab(next);
      next.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = tabs[(index - 1 + tabs.length) % tabs.length];
      activateTab(prev);
      prev.focus();
    }
  });
});

function matchesSearch(fields, query) {
  if (!query) return true;
  return fields.join(' ').toLowerCase().includes(query);
}

function renderOverview() {
  const pendingRequests = state.requests.filter((r) => r.status === 'Menunggu');
  const availableItems = state.items.filter((i) => i.status === 'Tersedia').length;

  navCountItems.textContent = String(state.items.length);
  navCountRequests.textContent = String(pendingRequests.length);
  navCountMessages.textContent = String(state.messages.length);
  navCountUsers.textContent = String(state.users.length);
  navCountBlogs.textContent = String((state.blogs || []).length);

  countsEl.innerHTML = `
    <div class="admin-count-card">
      <div class="admin-count-label">Jumlah Iklan (${availableItems} tersedia)</div>
      <div class="admin-count-value">${state.items.length}</div>
    </div>
    <div class="admin-count-card">
      <div class="admin-count-label">Permohonan Menunggu</div>
      <div class="admin-count-value">${pendingRequests.length}</div>
    </div>
    <div class="admin-count-card">
      <div class="admin-count-label">Mesej Hubungi</div>
      <div class="admin-count-value">${state.messages.length}</div>
    </div>
    <div class="admin-count-card">
      <div class="admin-count-label">Pengguna Berdaftar</div>
      <div class="admin-count-value">${state.users.length}</div>
    </div>
  `;

  const recentItems = state.items.slice(0, 3);
  const recentMessages = state.messages.slice(0, 3);
  const recentUsers = state.users.slice(0, 3);

  overviewCardsEl.innerHTML = `
    <article class="admin-overview-card">
      <div class="admin-overview-card-head">
        <h3>Permohonan Perlu Kelulusan</h3>
        <button type="button" class="btn btn-secondary" data-jump-tab="admin-tab-requests">Urus Semua</button>
      </div>
      ${
        pendingRequests.length
          ? `<ul class="admin-mini-list">
              ${pendingRequests
                .slice(0, 3)
                .map(
                  (r) => `
                    <li class="admin-mini-item">
                      <div>
                        <strong>${escapeHtml(r.itemTitle)}</strong>
                        <span>Pemohon: ${escapeHtml(r.requesterName)} · ${escapeHtml(r.contactInfo)}</span>
                      </div>
                      <span class="tag tag-status-ditempah">Menunggu</span>
                    </li>
                  `
                )
                .join('')}
            </ul>`
          : '<p class="field-hint">Tiada permohonan menunggu kelulusan buat masa ini.</p>'
      }
    </article>

    <article class="admin-overview-card">
      <div class="admin-overview-card-head">
        <h3>Iklan Terkini</h3>
        <button type="button" class="btn btn-secondary" data-jump-tab="admin-tab-items">Urus Iklan</button>
      </div>
      ${
        recentItems.length
          ? `<ul class="admin-mini-list">
              ${recentItems
                .map(
                  (item) => `
                    <li class="admin-mini-item">
                      <div>
                        <strong>${escapeHtml(item.title)}</strong>
                        <span>${escapeHtml(item.ownerName)} · ${escapeHtml(item.area)}</span>
                      </div>
                      <span class="tag ${statusTagClass(item.status)}">${escapeHtml(item.status)}</span>
                    </li>
                  `
                )
                .join('')}
            </ul>`
          : '<p class="field-hint">Belum ada iklan disiarkan.</p>'
      }
    </article>

    <article class="admin-overview-card">
      <div class="admin-overview-card-head">
        <h3>Mesej Hubungi Terkini</h3>
        <button type="button" class="btn btn-secondary" data-jump-tab="admin-tab-messages">Baca Semua</button>
      </div>
      ${
        recentMessages.length
          ? `<ul class="admin-mini-list">
              ${recentMessages
                .map(
                  (m) => `
                    <li class="admin-mini-item">
                      <div>
                        <strong>${escapeHtml(m.subject)}</strong>
                        <span>${escapeHtml(m.name)} (${escapeHtml(m.email)})</span>
                      </div>
                      <span>${escapeHtml(formatDateMalay(m.createdAt))}</span>
                    </li>
                  `
                )
                .join('')}
            </ul>`
          : '<p class="field-hint">Belum ada mesej dihantar melalui borang Hubungi Kami.</p>'
      }
    </article>

    <article class="admin-overview-card">
      <div class="admin-overview-card-head">
        <h3>Pengguna Terbaharu</h3>
        <button type="button" class="btn btn-secondary" data-jump-tab="admin-tab-users">Lihat Semua</button>
      </div>
      ${
        recentUsers.length
          ? `<ul class="admin-mini-list">
              ${recentUsers
                .map(
                  (u) => `
                    <li class="admin-mini-item">
                      <div>
                        <strong>${escapeHtml(u.name)}</strong>
                        <span>${escapeHtml(u.email)}</span>
                      </div>
                      <span class="tag ${u.role === 'admin' ? 'tag-status-tersedia' : 'tag-category'}">${u.role === 'admin' ? 'Admin' : 'Pengguna'}</span>
                    </li>
                  `
                )
                .join('')}
            </ul>`
          : '<p class="field-hint">Belum ada pengguna berdaftar.</p>'
      }
    </article>
  `;
}

function renderItems() {
  const query = filterItemsInput.value.trim().toLowerCase();
  const filtered = state.items.filter((item) =>
    matchesSearch([item.title, item.category, item.area, item.ownerName, item.status], query)
  );
  if (!filtered.length) {
    listItemsEl.innerHTML = `
      <div class="state-panel">
        <h3>Tiada iklan ditemui</h3>
        <p>${query ? 'Tiada iklan sepadan dengan kata kunci carian.' : 'Belum ada iklan disiarkan dalam sistem.'}</p>
      </div>
    `;
    return;
  }

  listItemsEl.innerHTML = `
    <div class="dashboard-list">
      ${filtered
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
                <p class="field-hint">Penderma: ${escapeHtml(item.ownerName)} · ${escapeHtml(formatDateMalay(item.createdAt))}</p>
              </div>
              <div class="dashboard-row-actions">
                <label class="sr-only" for="admin-status-${escapeHtml(item.id)}">Tukar status ${escapeHtml(item.title)}</label>
                <select class="inline-status-select" id="admin-status-${escapeHtml(item.id)}" data-admin-item-status="${escapeHtml(item.id)}">
                  <option value="Tersedia"${item.status === 'Tersedia' ? ' selected' : ''}>Tersedia</option>
                  <option value="Ditempah"${item.status === 'Ditempah' ? ' selected' : ''}>Ditempah</option>
                  <option value="Sudah Diambil"${item.status === 'Sudah Diambil' ? ' selected' : ''}>Sudah Diambil</option>
                </select>
                <button type="button" class="btn btn-danger" data-admin-delete-item="${escapeHtml(item.id)}" data-delete-label="${escapeHtml(item.title)}">Padam</button>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

function renderRequests() {
  const query = filterRequestsInput.value.trim().toLowerCase();
  const filtered = state.requests.filter((r) =>
    matchesSearch([r.itemTitle, r.requesterName, r.ownerName, r.status, r.message], query)
  );
  if (!filtered.length) {
    listRequestsEl.innerHTML = `
      <div class="state-panel">
        <h3>Tiada permohonan ditemui</h3>
        <p>${query ? 'Tiada permohonan sepadan dengan carian anda.' : 'Belum ada permohonan ambil barang direkodkan.'}</p>
      </div>
    `;
    return;
  }

  listRequestsEl.innerHTML = `
    <div class="dashboard-list">
      ${filtered
        .map(
          (r) => `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  <span class="tag ${requestStatusTagClass(r.status)}">${escapeHtml(r.status)}</span>
                  <span class="tag tag-category">${escapeHtml(formatDateMalay(r.createdAt))}</span>
                </div>
                <h3><a href="/item.html?id=${encodeURIComponent(r.itemId)}">${escapeHtml(r.itemTitle)}</a></h3>
                <p class="field-hint">Pemohon: ${escapeHtml(r.requesterName)} (${escapeHtml(r.contactInfo)}) → Penderma: ${escapeHtml(r.ownerName)}</p>
                <p class="field-hint">${escapeHtml(r.message)}</p>
              </div>
              <div class="dashboard-row-actions">
                ${
                  r.status === 'Menunggu'
                    ? `<button type="button" class="btn btn-primary" data-admin-request="${escapeHtml(r.id)}" data-decision="Diterima">Luluskan</button>
                       <button type="button" class="btn btn-secondary" data-admin-request="${escapeHtml(r.id)}" data-decision="Ditolak">Tolak</button>`
                    : `<button type="button" class="btn btn-secondary" data-admin-request="${escapeHtml(r.id)}" data-decision="Menunggu">Set Menunggu</button>`
                }
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

function renderMessages() {
  const query = filterMessagesInput.value.trim().toLowerCase();
  const filtered = state.messages.filter((m) =>
    matchesSearch([m.name, m.email, m.subject, m.message], query)
  );
  if (!filtered.length) {
    listMessagesEl.innerHTML = `
      <div class="state-panel">
        <h3>Tiada mesej hubungan</h3>
        <p>${query ? 'Tiada mesej sepadan dengan carian anda.' : 'Belum ada mesej dihantar melalui borang Hubungi Kami.'}</p>
      </div>
    `;
    return;
  }

  listMessagesEl.innerHTML = `
    <div class="dashboard-list">
      ${filtered
        .map(
          (m) => `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  <span class="tag tag-category">${escapeHtml(formatDateMalay(m.createdAt))}</span>
                </div>
                <h3>${escapeHtml(m.subject)}</h3>
                <p><strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.email)})</p>
                <p class="field-hint">${escapeHtml(m.message)}</p>
              </div>
              <div class="dashboard-row-actions">
                <button type="button" class="btn btn-danger" data-admin-delete-message="${escapeHtml(m.id)}" data-delete-label="${escapeHtml(m.subject)}">Padam</button>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

function renderUsers() {
  const query = filterUsersInput.value.trim().toLowerCase();
  const filtered = state.users.filter((u) =>
    matchesSearch([u.name, u.email, u.area, u.role || 'user'], query)
  );
  if (!filtered.length) {
    listUsersEl.innerHTML = `
      <div class="state-panel">
        <h3>Tiada pengguna ditemui</h3>
        <p>${query ? 'Tiada pengguna sepadan dengan carian anda.' : 'Belum ada pengguna berdaftar.'}</p>
      </div>
    `;
    return;
  }

  listUsersEl.innerHTML = `
    <div class="dashboard-list">
      ${filtered
        .map((u) => {
          const isAdmin = u.role === 'admin';
          const isSelf = u.uid === currentUser.uid;
          return `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  <span class="tag ${isAdmin ? 'tag-status-tersedia' : 'tag-category'}">${isAdmin ? 'Admin' : 'Pengguna'}</span>
                  ${u.area ? `<span class="tag tag-category">${escapeHtml(u.area)}</span>` : ''}
                </div>
                <h3><a href="/profile.html?uid=${encodeURIComponent(u.uid)}">${escapeHtml(u.name)}</a></h3>
                <p class="field-hint">${escapeHtml(u.email)}${u.phone ? ` · ${escapeHtml(u.phone)}` : ''}</p>
              </div>
              <div class="dashboard-row-actions">
                ${
                  isSelf
                    ? '<span class="field-hint">Akaun anda</span>'
                    : `<button type="button" class="btn btn-secondary" data-toggle-role="${escapeHtml(u.uid)}" data-next-role="${isAdmin ? 'user' : 'admin'}">
                         ${isAdmin ? 'Jadikan Pengguna' : 'Jadikan Admin'}
                       </button>`
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderBlogs() {
  const blogs = state.blogs || [];
  if (!blogs.length) {
    listBlogsEl.innerHTML = `
      <div class="state-panel">
        <h3>Belum ada artikel blog</h3>
        <p>Klik Tambah Artikel Blog untuk berkongsi aktiviti atau program komuniti ShareCycle.</p>
      </div>
    `;
    return;
  }

  listBlogsEl.innerHTML = `
    <div class="dashboard-list">
      ${blogs
        .map(
          (blog) => `
            <article class="dashboard-row">
              <div class="dashboard-row-main">
                <div class="item-tags">
                  ${blog.eventDate ? `<span class="tag tag-status-tersedia">${escapeHtml(blog.eventDate)}</span>` : ''}
                  ${blog.location ? `<span class="tag tag-category">${escapeHtml(blog.location)}</span>` : ''}
                </div>
                <h3><a href="/blog.html?id=${encodeURIComponent(blog.id)}" target="_blank" rel="noopener noreferrer">${escapeHtml(blog.title)}</a></h3>
                <p class="field-hint">${escapeHtml(blog.summary)}</p>
              </div>
              <div class="dashboard-row-actions">
                <button type="button" class="btn btn-secondary" data-admin-edit-blog="${escapeHtml(blog.id)}">Sunting</button>
                <button type="button" class="btn btn-danger" data-admin-delete-blog="${escapeHtml(blog.id)}" data-delete-label="${escapeHtml(blog.title)}">Padam</button>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

function renderAll() {
  renderOverview();
  renderItems();
  renderRequests();
  renderMessages();
  renderUsers();
  renderBlogs();
}

workspaceEl.addEventListener('change', async (event) => {
  const select = event.target.closest('[data-admin-item-status]');
  if (!select) return;
  const id = select.getAttribute('data-admin-item-status');
  const status = select.value;
  select.disabled = true;
  try {
    await apiRequest(`/api/admin/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showToast(`Status iklan ditukar kepada ${status}.`);
    await loadOverview();
  } catch (err) {
    showToast(err.message || 'Gagal mengemas kini status.');
    select.disabled = false;
  }
});

workspaceEl.addEventListener('click', async (event) => {
  const jumpBtn = event.target.closest('[data-jump-tab]');
  if (jumpBtn) {
    const targetTab = document.getElementById(jumpBtn.getAttribute('data-jump-tab'));
    if (targetTab) {
      activateTab(targetTab);
      targetTab.focus();
    }
    return;
  }

  const reqBtn = event.target.closest('[data-admin-request]');
  if (reqBtn) {
    const id = reqBtn.getAttribute('data-admin-request');
    const status = reqBtn.getAttribute('data-decision');
    reqBtn.disabled = true;
    try {
      await apiRequest(`/api/admin/requests/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Status permohonan dikemas kini kepada ${status}.`);
      await loadOverview();
    } catch (err) {
      showToast(err.message || 'Gagal mengemas kini permohonan.');
      reqBtn.disabled = false;
    }
    return;
  }

  const delItemBtn = event.target.closest('[data-admin-delete-item]');
  if (delItemBtn) {
    pendingDelete = {
      type: 'item',
      id: delItemBtn.getAttribute('data-admin-delete-item'),
    };
    deleteCopyEl.textContent = `Iklan "${delItemBtn.getAttribute('data-delete-label')}" akan dipadamkan secara kekal.`;
    deleteModal.open(delItemBtn);
    return;
  }

  const delMsgBtn = event.target.closest('[data-admin-delete-message]');
  if (delMsgBtn) {
    pendingDelete = {
      type: 'message',
      id: delMsgBtn.getAttribute('data-admin-delete-message'),
    };
    deleteCopyEl.textContent = `Mesej "${delMsgBtn.getAttribute('data-delete-label')}" akan dipadamkan secara kekal.`;
    deleteModal.open(delMsgBtn);
    return;
  }

  const editBlogBtn = event.target.closest('[data-admin-edit-blog]');
  if (editBlogBtn) {
    const blogId = editBlogBtn.getAttribute('data-admin-edit-blog');
    const blog = (state.blogs || []).find((b) => b.id === blogId);
    if (blog) openBlogEditor(blog, editBlogBtn);
    return;
  }

  const delBlogBtn = event.target.closest('[data-admin-delete-blog]');
  if (delBlogBtn) {
    pendingDelete = {
      type: 'blog',
      id: delBlogBtn.getAttribute('data-admin-delete-blog'),
    };
    deleteCopyEl.textContent = `Artikel blog "${delBlogBtn.getAttribute('data-delete-label')}" akan dipadamkan secara kekal.`;
    deleteModal.open(delBlogBtn);
    return;
  }

  const roleBtn = event.target.closest('[data-toggle-role]');
  if (roleBtn) {
    const uid = roleBtn.getAttribute('data-toggle-role');
    const role = roleBtn.getAttribute('data-next-role');
    roleBtn.disabled = true;
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      showToast(`Peranan pengguna dikemas kini kepada ${role}.`);
      await loadOverview();
    } catch (err) {
      showToast(err.message || 'Gagal menukar peranan pengguna.');
      roleBtn.disabled = false;
    }
  }
});

const blogModal = bindModal({
  backdrop: blogModalBackdrop,
  closeBtn: closeBlogModalBtn,
  onClose: () => {
    blogErrorEl.hidden = true;
    blogErrorEl.textContent = '';
  },
});

cancelBlogModalBtn.addEventListener('click', () => blogModal.close());

function openBlogEditor(blog, trigger) {
  editingBlogId = blog ? blog.id : '';
  removeBlogImageFlag = false;
  blogImageInput.value = '';
  blogErrorEl.hidden = true;
  blogModalTitleEl.textContent = blog ? 'Sunting Artikel Blog' : 'Tambah Artikel Blog';
  blogTitleInput.value = blog?.title || '';
  blogLocationInput.value = blog?.location || '';
  blogDateInput.value = blog?.eventDate || '';
  blogSummaryInput.value = blog?.summary || '';
  blogContentInput.value = blog?.content || '';

  if (blog?.imageUrl) {
    blogPreviewImg.src = blog.imageUrl;
    blogPreviewBox.hidden = false;
    blogRemoveImageWrap.hidden = false;
  } else {
    blogPreviewImg.src = '';
    blogPreviewBox.hidden = true;
    blogRemoveImageWrap.hidden = true;
  }
  blogModal.open(trigger);
}

if (newBlogBtn) {
  newBlogBtn.addEventListener('click', (event) => openBlogEditor(null, event.currentTarget));
}

blogImageInput.addEventListener('change', () => {
  blogErrorEl.hidden = true;
  const file = blogImageInput.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    blogErrorEl.textContent = 'Format gambar tidak disokong. Sila pilih JPG, PNG, atau WebP.';
    blogErrorEl.hidden = false;
    blogImageInput.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    blogErrorEl.textContent = 'Saiz gambar melebihi had 5MB.';
    blogErrorEl.hidden = false;
    blogImageInput.value = '';
    return;
  }
  if (blogPreviewObjectUrl) URL.revokeObjectURL(blogPreviewObjectUrl);
  blogPreviewObjectUrl = URL.createObjectURL(file);
  blogPreviewImg.src = blogPreviewObjectUrl;
  blogPreviewBox.hidden = false;
  blogRemoveImageWrap.hidden = false;
  removeBlogImageFlag = false;
});

blogRemoveImageBtn.addEventListener('click', () => {
  blogImageInput.value = '';
  if (blogPreviewObjectUrl) {
    URL.revokeObjectURL(blogPreviewObjectUrl);
    blogPreviewObjectUrl = '';
  }
  blogPreviewImg.src = '';
  blogPreviewBox.hidden = true;
  blogRemoveImageWrap.hidden = true;
  removeBlogImageFlag = true;
});

blogFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  blogErrorEl.hidden = true;

  const title = blogTitleInput.value.trim();
  const location = blogLocationInput.value.trim();
  const eventDate = blogDateInput.value.trim();
  const summary = blogSummaryInput.value.trim();
  const content = blogContentInput.value.trim();

  if (title.length < 4) {
    blogErrorEl.textContent = 'Tajuk artikel mesti sekurang-kurangnya 4 aksara.';
    blogErrorEl.hidden = false;
    blogTitleInput.focus();
    return;
  }
  if (summary.length < 10) {
    blogErrorEl.textContent = 'Ringkasan artikel mesti sekurang-kurangnya 10 aksara.';
    blogErrorEl.hidden = false;
    blogSummaryInput.focus();
    return;
  }
  if (content.length < 20) {
    blogErrorEl.textContent = 'Kandungan cerita mesti sekurang-kurangnya 20 aksara.';
    blogErrorEl.hidden = false;
    blogContentInput.focus();
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('location', location);
  formData.append('eventDate', eventDate);
  formData.append('summary', summary);
  formData.append('content', content);
  if (blogImageInput.files?.[0]) {
    formData.append('image', blogImageInput.files[0]);
  }
  if (editingBlogId && removeBlogImageFlag) {
    formData.append('removeImage', 'true');
  }

  blogSaveBtn.disabled = true;
  blogSaveBtn.textContent = 'Menyimpan...';

  try {
    const endpoint = editingBlogId ? `/api/admin/blogs/${encodeURIComponent(editingBlogId)}` : '/api/admin/blogs';
    const method = editingBlogId ? 'PUT' : 'POST';
    await apiRequest(endpoint, { method, body: formData });
    blogModal.close();
    showToast(editingBlogId ? 'Artikel blog dikemas kini.' : 'Artikel blog baharu disiarkan.');
    await loadOverview();
  } catch (err) {
    blogErrorEl.textContent = err.message || 'Gagal menyimpan artikel blog.';
    blogErrorEl.hidden = false;
  } finally {
    blogSaveBtn.disabled = false;
    blogSaveBtn.textContent = 'Simpan Artikel';
  }
});

filterItemsInput.addEventListener('input', renderItems);
filterRequestsInput.addEventListener('input', renderRequests);
filterMessagesInput.addEventListener('input', renderMessages);
filterUsersInput.addEventListener('input', renderUsers);

async function loadOverview() {
  overviewCardsEl.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>Memuatkan data pentadbir</h3>
      <p>Sila tunggu sebentar.</p>
    </div>
  `;

  try {
    state = await apiRequest('/api/admin/overview');
    renderAll();
  } catch (err) {
    workspaceEl.hidden = true;
    gateEl.innerHTML = `
      <div class="state-panel" role="alert">
        <h3>Akses Panel Admin Gagal</h3>
        <p>${escapeHtml(err.message || 'Tidak dapat memuatkan data pentadbir.')}</p>
        <a class="btn btn-secondary" href="/index.html">Kembali ke Laman Utama</a>
      </div>
    `;
  }
}

async function init() {
  currentUser = await initShell('admin');

  const openPreview = (trigger) => {
    if (previewFrame) previewFrame.src = '/index.html';
    previewModal.open(trigger);
  };

  const desktopPreviewBtn = document.getElementById('open-site-preview-btn');
  if (desktopPreviewBtn) {
    desktopPreviewBtn.addEventListener('click', (event) => openPreview(event.currentTarget));
  }
  document.querySelectorAll('[data-open-site-preview]').forEach((btn) => {
    btn.addEventListener('click', (event) => openPreview(event.currentTarget));
  });
  const topOverviewLink = document.getElementById('admin-top-overview-link');
  if (topOverviewLink) {
    topOverviewLink.addEventListener('click', (event) => {
      event.preventDefault();
      if (!previewBackdrop.hidden) previewModal.close();
      const overviewTab = document.getElementById('admin-tab-overview');
      if (overviewTab) activateTab(overviewTab);
    });
  }

  if (!currentUser) {
    const nextUrl = encodeURIComponent('/admin.html');
    gateEl.innerHTML = `
      <div class="state-panel">
        <h3>Log masuk sebagai Admin diperlukan</h3>
        <p>Sila log masuk menggunakan akaun pentadbir untuk membuka Panel Admin ShareCycle.</p>
        <a class="btn btn-primary" href="/auth.html?next=${nextUrl}">Log Masuk</a>
      </div>
    `;
    return;
  }

  if (currentUser.role !== 'admin') {
    gateEl.innerHTML = `
      <div class="state-panel" role="alert">
        <h3>Akses Ditolak</h3>
        <p>Akaun anda (${escapeHtml(currentUser.email)}) ialah pengguna biasa. Hanya pentadbir (Admin) dibenarkan membuka halaman ini.</p>
        <a class="btn btn-secondary" href="/index.html">Kembali ke Laman Utama</a>
      </div>
    `;
    return;
  }

  workspaceEl.hidden = false;
  await loadOverview();
}

init();
