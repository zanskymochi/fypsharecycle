import jwt from 'jsonwebtoken';

const FALLBACK_SECRET = 'sharecycle-dev-local-secret-change-in-env';

export function getJwtSecret() {
  return process.env.LOCAL_JWT_SECRET?.trim() || FALLBACK_SECRET;
}

export function isAdminEmail(email) {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export function signLocalToken(user) {
  return jwt.sign(
    { uid: user.uid, email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function createAuthMiddleware({ firebaseContext, store }) {
  async function resolveUser(req) {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return null;
    const token = header.slice(7).trim();
    if (!token) return null;

    if (firebaseContext.mode === 'firebase') {
      const decoded = await firebaseContext.auth.verifyIdToken(token);
      const profile = await store.findUserById(decoded.uid);
      const email = decoded.email || profile?.email || '';
      const role = profile?.role === 'admin' || isAdminEmail(email) ? 'admin' : 'user';
      return {
        uid: decoded.uid,
        email,
        name: profile?.name || decoded.name || email.split('@')[0] || 'Pengguna',
        area: profile?.area || '',
        phone: profile?.phone || '',
        bio: profile?.bio || '',
        avatarUrl: profile?.avatarUrl || '',
        role,
        createdAt: profile?.createdAt || '',
      };
    }

    const payload = jwt.verify(token, getJwtSecret());
    const profile = await store.findUserById(payload.uid);
    if (!profile) return null;
    const role = profile.role === 'admin' || isAdminEmail(profile.email) ? 'admin' : 'user';
    return {
      uid: profile.uid,
      email: profile.email,
      name: profile.name,
      area: profile.area || '',
      phone: profile.phone || '',
      bio: profile.bio || '',
      avatarUrl: profile.avatarUrl || '',
      role,
      createdAt: profile.createdAt || '',
    };
  }

  async function requireAuth(req, res, next) {
    try {
      const user = await resolveUser(req);
      if (!user) {
        return res.status(401).json({
          error: 'Sila log masuk terlebih dahulu untuk meneruskan tindakan ini.',
        });
      }
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({
        error: 'Sesi anda tidak sah atau telah tamat tempoh. Sila log masuk semula.',
      });
    }
  }

  async function optionalAuth(req, _res, next) {
    try {
      req.user = await resolveUser(req);
    } catch {
      req.user = null;
    }
    return next();
  }

  function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Akses ditolak. Halaman ini khusus untuk pentadbir (Admin) sahaja.',
      });
    }
    return next();
  }

  return { requireAuth, optionalAuth, requireAdmin };
}
