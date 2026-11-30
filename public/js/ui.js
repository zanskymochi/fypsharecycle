import { getAuthConfig, getStoredUser, logoutAccount, refreshCurrentUser } from './api.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDateMalay(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ms-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function statusTagClass(status) {
  if (status === 'Ditempah') return 'tag-status-ditempah';
  if (status === 'Sudah Diambil') return 'tag-status-diambil';
  return 'tag-status-tersedia';
}

export function requestStatusTagClass(status) {
  if (status === 'Diterima') return 'tag-status-tersedia';
  if (status === 'Ditolak') return 'tag-status-diambil';
  return 'tag-status-ditempah';
}

let toastTimer = null;

export function showToast(message) {
  let region = document.getElementById('toast-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
  }
  region.innerHTML = `<div class="toast">${escapeHtml(message)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    region.innerHTML = '';
  }, 4000);
}

export function bindModal({ backdrop, closeBtn, onClose }) {
  let lastTrigger = null;

  function close() {
    backdrop.hidden = true;
    document.body.style.overflow = '';
    if (typeof onClose === 'function') onClose();
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  function open(triggerEl) {
    lastTrigger = triggerEl || document.activeElement;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    const firstFocusable = backdrop.querySelector(
      'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])'
    );
    if (firstFocusable) firstFocusable.focus();
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', close);
  }

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !backdrop.hidden) {
      close();
    }
  });

  return { open, close };
}

export async function initShell(activePage) {
  const headerSlot = document.getElementById('site-header');
  const footerSlot = document.getElementById('site-footer');

  const user = (await refreshCurrentUser()) || getStoredUser();
  const cfg = await getAuthConfig();

  const navItems = [
    { id: 'catalog', href: '/index.html', label: 'Laman Utama' },
    { id: 'about', href: '/tentang.html', label: 'Tentang Kami' },
    { id: 'services', href: '/perkhidmatan.html', label: 'Perkhidmatan' },
    { id: 'contact', href: '/hubungi.html', label: 'Hubungi' },
  ];

  if (user) {
    navItems.push({ id: 'dashboard', href: '/dashboard.html', label: 'Iklan Saya' });
  }

  const renderLinks = () =>
    navItems
      .map(
        (item) =>
          `<a class="nav-link" href="${item.href}"${
            item.id === activePage ? ' aria-current="page"' : ''
          }>${item.label}</a>`
      )
      .join('');

  if (headerSlot) {
    headerSlot.className = 'site-header';
    headerSlot.innerHTML = `
      <div class="container header-inner">
        <a class="brand-lockup" href="/index.html">
          <span class="brand-badge" aria-hidden="true">S</span>
          <span class="brand-text">
            <span class="brand-name">ShareCycle</span>
            <span class="brand-sub">DERMA BARANGAN KOMUNITI</span>
          </span>
        </a>
        <nav class="desktop-nav" aria-label="Navigasi utama">
          ${renderLinks()}
        </nav>
        <div class="header-actions">
          ${
            user
              ? `<span class="user-chip">${escapeHtml(user.name)}</span>
                 <a class="btn btn-primary" href="/post.html">Mula Menderma</a>
                 <button type="button" class="btn btn-secondary" data-logout-btn>Log Keluar</button>`
              : `<a class="btn btn-primary" href="/auth.html">Log Masuk</a>`
          }
        </div>
        <button
          type="button"
          class="menu-toggle"
          id="mobile-menu-toggle"
          aria-expanded="false"
          aria-controls="mobile-drawer"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
          <span>Menu</span>
        </button>
      </div>
      <div class="mobile-drawer" id="mobile-drawer" hidden>
        <nav aria-label="Navigasi mudah alih">
          <ul class="mobile-nav-list">
            ${navItems
              .map(
                (item) =>
                  `<li><a class="nav-link" href="${item.href}"${
                    item.id === activePage ? ' aria-current="page"' : ''
                  }>${item.label}</a></li>`
              )
              .join('')}
            ${
              user
                ? `<li><span class="user-chip">Log masuk sebagai ${escapeHtml(user.name)}</span></li>
                   <li><a class="btn btn-primary" href="/post.html">Mula Menderma</a></li>
                   <li><button type="button" class="btn btn-secondary" data-logout-btn>Log Keluar</button></li>`
                : `<li><a class="btn btn-primary" href="/auth.html">Log Masuk / Daftar</a></li>
                   <li><a class="btn btn-secondary" href="/post.html">Mula Menderma</a></li>`
            }
          </ul>
        </nav>
      </div>
      <div class="mode-notice" id="mode-notice"${cfg.mode === 'firebase' ? ' hidden' : ''}>
        <div class="container">
          Mod simpanan tempatan aktif kerana kunci Firebase belum diisi dalam <code>.env</code>. Rujuk <code>FIREBASE_SETUP.md</code> untuk sambungan Firestore.
        </div>
      </div>
    `;

    const menuBtn = headerSlot.querySelector('#mobile-menu-toggle');
    const drawer = headerSlot.querySelector('#mobile-drawer');

    const closeDrawer = (restoreFocus = false) => {
      drawer.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) menuBtn.focus();
    };

    menuBtn.addEventListener('click', () => {
      const isOpen = !drawer.hidden;
      drawer.hidden = isOpen;
      menuBtn.setAttribute('aria-expanded', String(!isOpen));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !drawer.hidden) {
        closeDrawer(true);
      }
    });

    headerSlot.querySelectorAll('[data-logout-btn]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await logoutAccount();
        window.location.href = '/index.html';
      });
    });
  }

  if (footerSlot) {
    footerSlot.className = 'site-footer';
    footerSlot.innerHTML = `
      <div class="container footer-inner">
        <div class="footer-brand">
          <strong>ShareCycle</strong> · Platform derma dan perkongsian barangan terpakai percuma untuk komuniti Malaysia.
        </div>
        <div class="footer-links">
          <a href="/index.html">Laman Utama</a>
          <a href="/tentang.html">Tentang Kami</a>
          <a href="/perkhidmatan.html">Perkhidmatan</a>
          <a href="/hubungi.html">Hubungi</a>
          <a href="/post.html">Mula Menderma</a>
        </div>
      </div>
    `;
  }

  return user;
}
