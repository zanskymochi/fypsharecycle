import { loginAccount, registerAccount } from './api.js';
import { initShell } from './ui.js';

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const panelLogin = document.getElementById('panel-login');
const panelRegister = document.getElementById('panel-register');
const errorBox = document.getElementById('auth-error');

const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginBtn = document.getElementById('login-submit-btn');

const registerForm = document.getElementById('register-form');
const registerName = document.getElementById('register-name');
const registerEmail = document.getElementById('register-email');
const registerPassword = document.getElementById('register-password');
const registerArea = document.getElementById('register-area');
const registerPhone = document.getElementById('register-phone');
const registerBtn = document.getElementById('register-submit-btn');

const tabs = [tabLogin, tabRegister];

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
}

function selectTab(target) {
  clearError();
  const isLogin = target === tabLogin;
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabRegister.setAttribute('aria-selected', String(!isLogin));
  panelLogin.hidden = !isLogin;
  panelRegister.hidden = isLogin;
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const next = tabs[(index + 1) % tabs.length];
      selectTab(next);
      next.focus();
    }
  });
});

function nextDestination(user) {
  const raw = new URLSearchParams(window.location.search).get('next') || '';
  // Allow only same-origin relative paths to prevent open redirects.
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  if (user?.role === 'admin') {
    return '/admin.html';
  }
  return '/dashboard.html';
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  const email = loginEmail.value.trim();
  const password = loginPassword.value;

  if (!email || !password) {
    showError('Sila masukkan alamat e-mel dan kata laluan anda.');
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = 'Sedang log masuk...';

  try {
    const user = await loginAccount({ email, password });
    window.location.href = nextDestination(user);
  } catch (err) {
    showError(err.message || 'Log masuk gagal. Sila semak e-mel dan kata laluan anda.');
    loginBtn.disabled = false;
    loginBtn.textContent = 'Log Masuk';
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  const name = registerName.value.trim();
  const email = registerEmail.value.trim();
  const password = registerPassword.value;
  const area = registerArea.value.trim();
  const phone = registerPhone.value.trim();

  if (name.length < 2) {
    showError('Nama penuh mesti sekurang-kurangnya 2 aksara.');
    registerName.focus();
    return;
  }
  if (!email.includes('@')) {
    showError('Sila masukkan alamat e-mel yang sah.');
    registerEmail.focus();
    return;
  }
  if (password.length < 6) {
    showError('Kata laluan mesti sekurang-kurangnya 6 aksara.');
    registerPassword.focus();
    return;
  }

  registerBtn.disabled = true;
  registerBtn.textContent = 'Mendaftar akaun...';

  try {
    const user = await registerAccount({ name, email, password, area, phone });
    window.location.href = nextDestination(user);
  } catch (err) {
    showError(err.message || 'Pendaftaran gagal. Sila cuba lagi.');
    registerBtn.disabled = false;
    registerBtn.textContent = 'Daftar Akaun';
  }
});

async function init() {
  if (new URLSearchParams(window.location.search).get('mode') === 'register') {
    selectTab(tabRegister);
  }
  const user = await initShell('');
  if (user) {
    window.location.href = nextDestination(user);
  }
}

init();
