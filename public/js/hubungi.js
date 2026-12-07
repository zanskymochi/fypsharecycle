import { apiRequest } from './api.js';
import { initShell } from './ui.js';

const form = document.getElementById('contact-form');
const nameInput = document.getElementById('contact-name');
const emailInput = document.getElementById('contact-email');
const subjectInput = document.getElementById('contact-subject');
const messageInput = document.getElementById('contact-message');
const errorBox = document.getElementById('contact-error');
const successBox = document.getElementById('contact-success');
const submitBtn = document.getElementById('contact-submit-btn');

const activePage = document.body.dataset.page || 'about';

if (form) {
  form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.hidden = true;
  successBox.hidden = true;

  const payload = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    subject: subjectInput.value.trim(),
    message: messageInput.value.trim(),
  };

  if (payload.name.length < 2) {
    errorBox.textContent = 'Sila masukkan nama penuh anda (minimum 2 aksara).';
    errorBox.hidden = false;
    nameInput.focus();
    return;
  }
  if (!payload.email.includes('@')) {
    errorBox.textContent = 'Sila masukkan alamat e-mel yang sah.';
    errorBox.hidden = false;
    emailInput.focus();
    return;
  }
  if (payload.subject.length < 3) {
    errorBox.textContent = 'Sila nyatakan subjek mesej anda.';
    errorBox.hidden = false;
    subjectInput.focus();
    return;
  }
  if (payload.message.length < 10) {
    errorBox.textContent = 'Sila tulis mesej anda sekurang-kurangnya 10 aksara.';
    errorBox.hidden = false;
    messageInput.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Menghantar...';

  try {
    const res = await apiRequest('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    form.reset();
    successBox.textContent = res.message || 'Mesej anda telah dihantar.';
    successBox.hidden = false;
  } catch (err) {
    errorBox.textContent = err.message || 'Gagal menghantar mesej. Sila cuba lagi.';
    errorBox.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Hantar Mesej';
  }
  });
}

initShell(activePage);
