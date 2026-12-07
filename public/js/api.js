const TOKEN_KEY = 'sharecycle_token';
const USER_KEY = 'sharecycle_user';

let authConfigPromise = null;
let firebaseClientPromise = null;

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function getAuthConfig() {
  if (!authConfigPromise) {
    authConfigPromise = fetch('/api/auth/config')
      .then((res) => (res.ok ? res.json() : { mode: 'local', firebaseWebConfig: null }))
      .catch(() => ({ mode: 'local', firebaseWebConfig: null }));
  }
  return authConfigPromise;
}

async function getFirebaseAuthClient(webConfig) {
  if (!firebaseClientPromise) {
    firebaseClientPromise = (async () => {
      const [{ initializeApp }, authMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.3.1/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.3.1/firebase-auth.js'),
      ]);
      const app = initializeApp(webConfig);
      const auth = authMod.getAuth(app);
      return { auth, authMod };
    })();
  }
  return firebaseClientPromise;
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearSession();
    }
    const err = new Error(payload?.error || 'Permintaan gagal diproses. Sila cuba lagi.');
    err.status = response.status;
    err.details = payload?.details || [];
    throw err;
  }

  return payload;
}

export async function refreshCurrentUser() {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const { user } = await apiRequest('/api/auth/me');
    saveSession(token, user);
    return user;
  } catch {
    clearSession();
    return null;
  }
}

export async function updateProfile(payload) {
  const token = getStoredToken();
  const body = payload instanceof FormData ? payload : JSON.stringify(payload);
  const { user } = await apiRequest('/api/auth/profile', {
    method: 'POST',
    body,
  });
  if (token) {
    saveSession(token, user);
  }
  return user;
}

export async function registerAccount({ name, email, password, area, phone }) {
  const cfg = await getAuthConfig();

  if (cfg.mode === 'firebase' && cfg.firebaseWebConfig) {
    const { auth, authMod } = await getFirebaseAuthClient(cfg.firebaseWebConfig);
    const cred = await authMod.createUserWithEmailAndPassword(auth, email, password);
    await authMod.updateProfile(cred.user, { displayName: name });
    const idToken = await cred.user.getIdToken();
    saveSession(idToken, { uid: cred.user.uid, email, name, area, phone });
    const { user } = await apiRequest('/api/auth/profile', {
      method: 'POST',
      body: JSON.stringify({ name, area, phone }),
    });
    saveSession(idToken, user);
    return user;
  }

  const data = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, area, phone }),
  });
  saveSession(data.token, data.user);
  return data.user;
}

export async function loginAccount({ email, password }) {
  const cfg = await getAuthConfig();

  if (cfg.mode === 'firebase' && cfg.firebaseWebConfig) {
    const { auth, authMod } = await getFirebaseAuthClient(cfg.firebaseWebConfig);
    const cred = await authMod.signInWithEmailAndPassword(auth, email, password);
    const idToken = await cred.user.getIdToken();
    saveSession(idToken, { uid: cred.user.uid, email: cred.user.email, name: cred.user.displayName || email });
    const { user } = await apiRequest('/api/auth/me');
    saveSession(idToken, user);
    return user;
  }

  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  saveSession(data.token, data.user);
  return data.user;
}

export async function logoutAccount() {
  const cfg = await getAuthConfig();
  if (cfg.mode === 'firebase' && cfg.firebaseWebConfig) {
    try {
      const { auth, authMod } = await getFirebaseAuthClient(cfg.firebaseWebConfig);
      await authMod.signOut(auth);
    } catch {
      // Clear local session even if Firebase sign-out fails offline.
    }
  }
  clearSession();
}
