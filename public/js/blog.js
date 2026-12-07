import { apiRequest } from './api.js';
import { escapeHtml, formatDateMalay, initShell } from './ui.js';

const container = document.getElementById('blog-container');
const backLink = document.getElementById('blog-back-link');
const headingEl = document.getElementById('blog-page-heading');
const subtitleEl = document.getElementById('blog-page-subtitle');

function renderLoading() {
  container.innerHTML = `
    <div class="state-panel" role="status">
      <div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>
      <h3>Memuatkan catatan aktiviti</h3>
      <p>Sila tunggu sebentar.</p>
    </div>
  `;
}

function renderEmpty() {
  container.innerHTML = `
    <div class="state-panel">
      <h3>Belum ada catatan blog disiarkan</h3>
      <p>Pentadbir ShareCycle akan berkongsi laporan aktiviti dan program komuniti di sini tidak lama lagi.</p>
      <a class="btn btn-primary" href="/index.html">Kembali ke Laman Utama</a>
    </div>
  `;
}

function renderError(message) {
  container.innerHTML = `
    <div class="state-panel" role="alert">
      <h3>Artikel blog gagal dimuatkan</h3>
      <p>${escapeHtml(message)}</p>
      <button type="button" class="btn btn-primary" id="retry-blog-btn">Cuba Muat Semula</button>
    </div>
  `;
  const btn = document.getElementById('retry-blog-btn');
  if (btn) btn.addEventListener('click', loadBlogPage);
}

function renderArticle(blog) {
  backLink.hidden = false;
  headingEl.textContent = blog.title;
  subtitleEl.textContent = `${blog.location || 'Komuniti ShareCycle'} · ${blog.eventDate || formatDateMalay(blog.createdAt)}`;
  document.title = `${blog.title} | Blog ShareCycle`;

  container.innerHTML = `
    <article class="blog-article">
      ${
        blog.imageUrl
          ? `<div class="blog-article-media">
               <img src="${escapeHtml(blog.imageUrl)}" alt="Gambar aktiviti ${escapeHtml(blog.title)}" width="960" height="540" fetchpriority="high">
             </div>`
          : ''
      }
      <div class="blog-article-body">
        <div class="item-tags">
          ${blog.eventDate ? `<span class="tag tag-status-tersedia">${escapeHtml(blog.eventDate)}</span>` : ''}
          ${blog.location ? `<span class="tag tag-category">${escapeHtml(blog.location)}</span>` : ''}
          <span class="tag tag-category">Oleh ${escapeHtml(blog.authorName || 'Admin ShareCycle')}</span>
        </div>
        <p class="field-hint">${escapeHtml(blog.summary)}</p>
        <div class="blog-article-content">${escapeHtml(blog.content)}</div>
      </div>
    </article>
  `;
}

function renderList(blogs) {
  backLink.hidden = true;
  headingEl.textContent = 'Blog Aktiviti ShareCycle';
  subtitleEl.textContent = 'Cerita di sebalik program komuniti, jelajah universiti, dan usaha menggerakkan amalan kitar semula bersama masyarakat.';
  document.title = 'Blog Aktiviti Komuniti | ShareCycle';

  if (!blogs.length) {
    renderEmpty();
    return;
  }

  container.innerHTML = `
    <div class="blog-grid">
      ${blogs
        .map(
          (blog, idx) => `
            <article class="blog-card">
              ${
                blog.imageUrl
                  ? `<div class="blog-media">
                       <img src="${escapeHtml(blog.imageUrl)}" alt="Gambar aktiviti ${escapeHtml(blog.title)}" width="640" height="360"${
                         idx === 0 ? ' fetchpriority="high"' : ' loading="lazy"'
                       }>
                     </div>`
                  : ''
              }
              <div class="blog-card-body">
                <div class="item-tags">
                  ${blog.eventDate ? `<span class="tag tag-status-tersedia">${escapeHtml(blog.eventDate)}</span>` : ''}
                  ${blog.location ? `<span class="tag tag-category">${escapeHtml(blog.location)}</span>` : ''}
                </div>
                <h2><a href="/blog.html?id=${encodeURIComponent(blog.id)}">${escapeHtml(blog.title)}</a></h2>
                <p>${escapeHtml(blog.summary)}</p>
                <div class="item-footer-action" style="margin-top: auto;">
                  <a class="btn btn-secondary" href="/blog.html?id=${encodeURIComponent(blog.id)}">Baca Catatan Penuh</a>
                </div>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

async function loadBlogPage() {
  const id = new URLSearchParams(window.location.search).get('id') || '';
  renderLoading();
  try {
    if (id) {
      const { blog } = await apiRequest(`/api/blogs/${encodeURIComponent(id)}`);
      renderArticle(blog);
    } else {
      const { blogs } = await apiRequest('/api/blogs');
      renderList(blogs || []);
    }
  } catch (err) {
    renderError(err.message || 'Tidak dapat memuatkan catatan blog.');
  }
}

async function init() {
  await initShell('blog');
  await loadBlogPage();
}

init();
