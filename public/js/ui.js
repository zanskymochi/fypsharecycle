import { getStoredUser, logoutAccount, refreshCurrentUser } from './api.js';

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

function renderSmallAvatar(user) {
  if (user?.avatarUrl) {
    return `<img src="${escapeHtml(user.avatarUrl)}" alt="" width="28" height="28">`;
  }
  return escapeHtml((user?.name || 'P').trim().charAt(0).toUpperCase());
}

export async function initShell(activePage) {
  const headerSlot = document.getElementById('site-header');
  const footerSlot = document.getElementById('site-footer');

  const user = (await refreshCurrentUser()) || getStoredUser();
  const isAdminView = activePage === 'admin';
  const isAdminUser = user?.role === 'admin';

  if (isAdminView) {
    if (headerSlot) {
      headerSlot.className = 'site-header';
      headerSlot.innerHTML = `
        <div class="container header-inner">
          <a class="brand-lockup" href="/admin.html">
            <span class="brand-badge" aria-hidden="true">S</span>
            <span class="brand-text">
              <span class="brand-name">ShareCycle</span>
              <span class="brand-sub">PANEL PENTADBIR</span>
            </span>
          </a>
          <nav class="desktop-nav" aria-label="Navigasi pentadbir">
            <a class="nav-link" href="/admin.html" aria-current="page" id="admin-top-overview-link">Panel Admin</a>
            <button type="button" class="nav-link" id="open-site-preview-btn">Laman Utama</button>
          </nav>
          <div class="header-actions">
            ${
              user
                ? `<a class="user-chip-link" href="/profile.html" aria-label="Buka profil ${escapeHtml(user.name)}">
                     <span class="user-avatar-sm" aria-hidden="true">${renderSmallAvatar(user)}</span>
                     <span>${escapeHtml(user.name)}</span>
                   </a>`
                : `<a class="btn btn-primary" href="/auth.html?next=%2Fadmin.html">Log Masuk</a>`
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
          <nav aria-label="Navigasi pentadbir mudah alih">
            <ul class="mobile-nav-list">
              <li><a class="nav-link" href="/admin.html" aria-current="page">Panel Admin (Overview)</a></li>
              <li><button type="button" class="nav-link" data-open-site-preview>Laman Utama (Pop-up)</button></li>
              ${
                user
                  ? `<li><a class="nav-link" href="/profile.html">Profil (${escapeHtml(user.name)})</a></li>
                     <li><button type="button" class="btn btn-secondary" data-logout-btn>Log Keluar</button></li>`
                  : `<li><a class="btn btn-primary" href="/auth.html?next=%2Fadmin.html">Log Masuk</a></li>`
              }
            </ul>
          </nav>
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
        if (event.key === 'Escape' && !drawer.hidden) closeDrawer(true);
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
            <strong>ShareCycle</strong> · Panel Pentadbir Sistem.
          </div>
          <div class="footer-links">
            <a href="/admin.html">Panel Admin</a>
            <a href="/profile.html">Profil</a>
          </div>
        </div>
      `;
    }

    initMotion(headerSlot);
    return user;
  }

  const navItems = [
    { id: 'catalog', href: '/index.html', label: 'Laman Utama' },
    { id: 'services', href: '/perkhidmatan.html', label: 'Perkhidmatan' },
    { id: 'blog', href: '/blog.html', label: 'Blog' },
    { id: 'about', href: '/tentang.html', label: 'Tentang Kami' },
  ];

  if (user && !isAdminUser) {
    navItems.push({ id: 'dashboard', href: '/dashboard.html', label: 'Iklan Saya' });
  }
  if (isAdminUser) {
    navItems.push({ id: 'admin', href: '/admin.html', label: 'Panel Admin' });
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
              ? `${isAdminUser ? '<a class="btn btn-primary" href="/admin.html">Panel Admin</a>' : '<a class="btn btn-primary" href="/post.html">Mula Menderma</a>'}
                 <a class="user-chip-link" href="/profile.html" aria-label="Buka profil ${escapeHtml(user.name)}">
                   <span class="user-avatar-sm" aria-hidden="true">${renderSmallAvatar(user)}</span>
                   <span>${escapeHtml(user.name)}</span>
                 </a>`
              : `<a class="btn btn-header-register" href="/auth.html?mode=register">Daftar Akaun</a>
                 <a class="btn btn-primary" href="/auth.html">Log Masuk</a>`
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
                ? `<li><a class="nav-link" href="/profile.html"${activePage === 'profile' ? ' aria-current="page"' : ''}>Profil (${escapeHtml(user.name)})</a></li>
                   ${isAdminUser ? '<li><a class="btn btn-primary" href="/admin.html">Panel Admin</a></li>' : '<li><a class="btn btn-primary" href="/post.html">Mula Menderma</a></li>'}
                   <li><button type="button" class="btn btn-secondary" data-logout-btn>Log Keluar</button></li>`
                : `<li><a class="btn btn-primary" href="/auth.html">Log Masuk</a></li>
                   <li><a class="btn btn-header-register" href="/auth.html?mode=register">Daftar Akaun</a></li>
                   <li><a class="btn btn-secondary" href="/post.html">Mula Menderma</a></li>`
            }
          </ul>
        </nav>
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
          <a href="/perkhidmatan.html">Perkhidmatan</a>
          <a href="/blog.html">Blog</a>
          <a href="/tentang.html">Tentang Kami</a>
          <a href="/post.html">Mula Menderma</a>
        </div>
      </div>
    `;
  }

  initMotion(headerSlot);

  return user;
}

const REVEAL_SELECTOR = [
  '.page-head',
  '.section-heading-block',
  '.feature-card',
  '.step-card',
  '.item-card',
  '.faq-item',
  '.contact-info-card',
  '.form-card',
  '.profile-card',
  '.blog-card',
  '.detail-panel',
  '.dashboard-row',
  '.state-panel',
].join(', ');

function initHeaderScroll(headerSlot) {
  if (!headerSlot) return;
  let ticking = false;
  const update = () => {
    headerSlot.classList.toggle('is-scrolled', window.scrollY > 8);
    ticking = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

function initMotion(headerSlot) {
  initHeaderScroll(headerSlot);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('motion-ready');

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-visible');
        revealObserver.unobserve(el);
        // Swap to the card's own hover timing once the entrance has finished.
        const delay = parseInt(el.style.getPropertyValue('--reveal-delay'), 10) || 0;
        setTimeout(() => el.classList.add('is-revealed'), delay + 700);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );

  const prepareReveal = (el) => {
    if (el.dataset.reveal) return;
    el.dataset.reveal = 'true';
    const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
    const index = Math.max(0, siblings.indexOf(el));
    el.style.setProperty('--reveal-delay', `${Math.min(index, 6) * 70}ms`);
    revealObserver.observe(el);
  };

  const prepareImage = (img) => {
    if (img.dataset.fade || img.loading !== 'lazy') return;
    img.dataset.fade = 'true';
    if (img.complete && img.naturalWidth > 0) return;
    img.classList.add('img-fade');
    const done = () => img.classList.add('is-loaded');
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  };

  const scan = (root) => {
    if (!(root instanceof Element)) return;
    if (root.matches(REVEAL_SELECTOR)) prepareReveal(root);
    root.querySelectorAll(REVEAL_SELECTOR).forEach(prepareReveal);
    if (root.tagName === 'IMG') prepareImage(root);
    root.querySelectorAll('img').forEach(prepareImage);
  };

  scan(document.body);

  // Catalog cards and dashboard rows are rendered after data loads.
  new MutationObserver((mutations) => {
    mutations.forEach((mutation) => mutation.addedNodes.forEach(scan));
  }).observe(document.body, { childList: true, subtree: true });
}
