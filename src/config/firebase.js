import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';

function loadServiceAccountFromEnv() {
  const accountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  if (accountPath) {
    const resolved = path.resolve(process.cwd(), accountPath);
    if (fs.existsSync(resolved)) {
      return JSON.parse(fs.readFileSync(resolved, 'utf8'));
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey.replace(/\\n/g, '\n'),
    };
  }

  const defaultLocalFile = path.resolve(process.cwd(), 'serviceAccountKey.json');
  if (fs.existsSync(defaultLocalFile)) {
    return JSON.parse(fs.readFileSync(defaultLocalFile, 'utf8'));
  }

  return null;
}

export function getPublicWebConfig() {
  const apiKey = process.env.FIREBASE_WEB_API_KEY?.trim();
  const authDomain = process.env.FIREBASE_WEB_AUTH_DOMAIN?.trim();
  const projectId = process.env.FIREBASE_WEB_PROJECT_ID?.trim();
  const storageBucket = process.env.FIREBASE_WEB_STORAGE_BUCKET?.trim();
  const messagingSenderId = process.env.FIREBASE_WEB_MESSAGING_SENDER_ID?.trim();
  const appId = process.env.FIREBASE_WEB_APP_ID?.trim();

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: storageBucket || `${projectId}.firebasestorage.app`,
    messagingSenderId: messagingSenderId || '',
    appId,
  };
}

export function initFirebaseContext(requestedMode = process.env.STORAGE_MODE || 'auto') {
  const modePref = requestedMode.toLowerCase();
  if (modePref === 'local') {
    return {
      mode: 'local',
      reason: 'STORAGE_MODE ditetapkan kepada local.',
      db: null,
      auth: null,
      bucket: null,
      webConfig: null,
    };
  }

  const serviceAccount = loadServiceAccountFromEnv();
  if (!serviceAccount) {
    if (modePref === 'firebase') {
      throw new Error(
        'STORAGE_MODE=firebase memerlukan fail serviceAccountKey.json atau pemboleh ubah FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, dan FIREBASE_PRIVATE_KEY dalam .env.'
      );
    }
    return {
      mode: 'local',
      reason: 'Kredensial Firebase belum dikonfigurasi; menggunakan simpanan tempatan buat sementara.',
      db: null,
      auth: null,
      bucket: null,
      webConfig: null,
    };
  }

  const storageBucket =
    process.env.FIREBASE_STORAGE_BUCKET?.trim() ||
    `${serviceAccount.project_id}.firebasestorage.app`;

  let app;
  if (admin.apps.length > 0) {
    app = admin.apps[0];
  } else {
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket,
    });
  }

  return {
    mode: 'firebase',
    reason: 'Bersambung ke Firebase Firestore, Authentication, dan Storage.',
    db: app.firestore(),
    auth: app.auth(),
    bucket: app.storage().bucket(storageBucket),
    webConfig: getPublicWebConfig(),
  };
}
