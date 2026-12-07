import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function matchesFilters(item, filters = {}) {
  const q = (filters.q || '').trim().toLowerCase();
  if (q) {
    const haystack = [item.title, item.description, item.area, item.category, item.ownerName]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (filters.category && item.category !== filters.category) return false;
  if (filters.condition && item.condition !== filters.condition) return false;
  if (filters.status && item.status !== filters.status) return false;
  if (filters.ownerId && item.ownerId !== filters.ownerId) return false;

  if (filters.area) {
    const areaQuery = filters.area.trim().toLowerCase();
    if (!item.area.toLowerCase().includes(areaQuery)) return false;
  }

  return true;
}

function extensionFromMime(mimeType) {
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/webp') return '.webp';
  return '.jpg';
}

export class LocalJsonStore {
  constructor({ dataDir, uploadsDir }) {
    this.mode = 'local';
    this.dataDir = dataDir;
    this.uploadsDir = uploadsDir;
    this.dbFile = path.join(dataDir, 'local-db.json');

    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.mkdirSync(this.uploadsDir, { recursive: true });

    if (!fs.existsSync(this.dbFile)) {
      this._writeDb({ users: [], items: [], requests: [], messages: [], blogs: [] });
    }
  }

  _readDb() {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.dbFile, 'utf8'));
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        items: Array.isArray(parsed.items) ? parsed.items : [],
        requests: Array.isArray(parsed.requests) ? parsed.requests : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        blogs: Array.isArray(parsed.blogs) ? parsed.blogs : [],
      };
    } catch {
      return { users: [], items: [], requests: [], messages: [], blogs: [] };
    }
  }

  _writeDb(data) {
    const tempFile = `${this.dbFile}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, this.dbFile);
  }

  async findUserByEmail(email) {
    const normalized = email.trim().toLowerCase();
    const db = this._readDb();
    return db.users.find((u) => u.email === normalized) || null;
  }

  async findUserById(uid) {
    const db = this._readDb();
    return db.users.find((u) => u.uid === uid) || null;
  }

  async saveUser(user) {
    const db = this._readDb();
    const idx = db.users.findIndex((u) => u.uid === user.uid);
    if (idx === -1) {
      db.users.push(user);
    } else {
      db.users[idx] = { ...db.users[idx], ...user };
    }
    this._writeDb(db);
    return user;
  }

  async listItems(filters = {}) {
    const db = this._readDb();
    return db.items
      .filter((item) => matchesFilters(item, filters))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getItemById(id) {
    const db = this._readDb();
    return db.items.find((item) => item.id === id) || null;
  }

  async createItem(itemData) {
    const db = this._readDb();
    const now = new Date().toISOString();
    const item = {
      id: crypto.randomUUID(),
      ...itemData,
      createdAt: itemData.createdAt || now,
      updatedAt: itemData.updatedAt || now,
    };
    db.items.push(item);
    this._writeDb(db);
    return item;
  }

  async updateItem(id, updates) {
    const db = this._readDb();
    const idx = db.items.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    db.items[idx] = {
      ...db.items[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this._writeDb(db);
    return db.items[idx];
  }

  async deleteItem(id) {
    const db = this._readDb();
    const existing = db.items.find((item) => item.id === id);
    if (!existing) return false;
    db.items = db.items.filter((item) => item.id !== id);
    db.requests = db.requests.filter((req) => req.itemId !== id);
    this._writeDb(db);
    await this.deleteImage(existing.imageUrl);
    return true;
  }

  async createRequest(requestData) {
    const db = this._readDb();
    const record = {
      id: crypto.randomUUID(),
      ...requestData,
      createdAt: new Date().toISOString(),
    };
    db.requests.push(record);
    this._writeDb(db);
    return record;
  }

  async getRequestById(id) {
    const db = this._readDb();
    return db.requests.find((req) => req.id === id) || null;
  }

  async findActiveRequest(itemId, requesterId) {
    const db = this._readDb();
    return (
      db.requests.find(
        (req) =>
          req.itemId === itemId &&
          req.requesterId === requesterId &&
          req.status !== 'Ditolak'
      ) || null
    );
  }

  async listIncomingRequests(ownerId) {
    const db = this._readDb();
    return db.requests
      .filter((req) => req.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listOutgoingRequests(requesterId) {
    const db = this._readDb();
    return db.requests
      .filter((req) => req.requesterId === requesterId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateRequestStatus(id, status) {
    const db = this._readDb();
    const idx = db.requests.findIndex((req) => req.id === id);
    if (idx === -1) return null;
    db.requests[idx] = {
      ...db.requests[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    this._writeDb(db);
    return db.requests[idx];
  }

  async saveImage(file) {
    if (!file) return '';
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extensionFromMime(file.mimetype)}`;
    const dest = path.join(this.uploadsDir, filename);
    fs.writeFileSync(dest, file.buffer);
    return `/uploads/${filename}`;
  }

  async deleteImage(imageUrl) {
    if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
    const filename = path.basename(imageUrl);
    const fullPath = path.join(this.uploadsDir, filename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  async createContactMessage(messageData) {
    const db = this._readDb();
    const record = {
      id: crypto.randomUUID(),
      ...messageData,
      createdAt: new Date().toISOString(),
    };
    db.messages.push(record);
    this._writeDb(db);
    return record;
  }

  async listAllUsers() {
    const db = this._readDb();
    return db.users
      .map(({ passwordHash, ...safe }) => safe)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async listAllRequests() {
    const db = this._readDb();
    return [...db.requests].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async listContactMessages() {
    const db = this._readDb();
    return [...db.messages].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async deleteContactMessage(id) {
    const db = this._readDb();
    const before = db.messages.length;
    db.messages = db.messages.filter((msg) => msg.id !== id);
    if (db.messages.length === before) return false;
    this._writeDb(db);
    return true;
  }

  async listBlogs() {
    const db = this._readDb();
    return [...db.blogs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async getBlogById(id) {
    const db = this._readDb();
    return db.blogs.find((b) => b.id === id) || null;
  }

  async createBlog(blogData) {
    const db = this._readDb();
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      ...blogData,
      createdAt: now,
      updatedAt: now,
    };
    db.blogs.push(record);
    this._writeDb(db);
    return record;
  }

  async updateBlog(id, updates) {
    const db = this._readDb();
    const idx = db.blogs.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    db.blogs[idx] = {
      ...db.blogs[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this._writeDb(db);
    return db.blogs[idx];
  }

  async deleteBlog(id) {
    const db = this._readDb();
    const existing = db.blogs.find((b) => b.id === id);
    if (!existing) return false;
    db.blogs = db.blogs.filter((b) => b.id !== id);
    this._writeDb(db);
    await this.deleteImage(existing.imageUrl);
    return true;
  }
}

export class FirebaseStore {
  constructor({ db, bucket, uploadsDir }) {
    this.mode = 'firebase';
    this.db = db;
    this.bucket = bucket;
    this.uploadsDir = uploadsDir;
    if (this.uploadsDir) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  async findUserByEmail(email) {
    const normalized = email.trim().toLowerCase();
    const snap = await this.db.collection('users').where('email', '==', normalized).limit(1).get();
    if (snap.empty) return null;
    return snap.docs[0].data();
  }

  async findUserById(uid) {
    const doc = await this.db.collection('users').doc(uid).get();
    return doc.exists ? doc.data() : null;
  }

  async saveUser(user) {
    await this.db.collection('users').doc(user.uid).set(user, { merge: true });
    return user;
  }

  async listItems(filters = {}) {
    // Filter in memory after ordering by createdAt so users do not need manual composite Firestore indexes.
    const snap = await this.db.collection('items').orderBy('createdAt', 'desc').limit(200).get();
    const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return items.filter((item) => matchesFilters(item, filters));
  }

  async getItemById(id) {
    const doc = await this.db.collection('items').doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  async createItem(itemData) {
    const now = new Date().toISOString();
    const ref = this.db.collection('items').doc();
    const item = {
      id: ref.id,
      ...itemData,
      createdAt: itemData.createdAt || now,
      updatedAt: itemData.updatedAt || now,
    };
    await ref.set(item);
    return item;
  }

  async updateItem(id, updates) {
    const ref = this.db.collection('items').doc(id);
    const existing = await ref.get();
    if (!existing.exists) return null;
    const merged = {
      ...existing.data(),
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await ref.set(merged, { merge: true });
    return merged;
  }

  async deleteItem(id) {
    const ref = this.db.collection('items').doc(id);
    const existing = await ref.get();
    if (!existing.exists) return false;
    const item = existing.data();

    const reqSnap = await this.db.collection('requests').where('itemId', '==', id).get();
    const batch = this.db.batch();
    batch.delete(ref);
    reqSnap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    await this.deleteImage(item.imageUrl);
    return true;
  }

  async createRequest(requestData) {
    const ref = this.db.collection('requests').doc();
    const record = {
      id: ref.id,
      ...requestData,
      createdAt: new Date().toISOString(),
    };
    await ref.set(record);
    return record;
  }

  async getRequestById(id) {
    const doc = await this.db.collection('requests').doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  async findActiveRequest(itemId, requesterId) {
    const snap = await this.db
      .collection('requests')
      .where('itemId', '==', itemId)
      .where('requesterId', '==', requesterId)
      .get();
    const active = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .find((req) => req.status !== 'Ditolak');
    return active || null;
  }

  async listIncomingRequests(ownerId) {
    const snap = await this.db.collection('requests').where('ownerId', '==', ownerId).get();
    return snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listOutgoingRequests(requesterId) {
    const snap = await this.db.collection('requests').where('requesterId', '==', requesterId).get();
    return snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateRequestStatus(id, status) {
    const ref = this.db.collection('requests').doc(id);
    const existing = await ref.get();
    if (!existing.exists) return null;
    const updated = {
      ...existing.data(),
      id,
      status,
      updatedAt: new Date().toISOString(),
    };
    await ref.set(updated, { merge: true });
    return updated;
  }

  async saveImage(file) {
    if (!file) return '';
    const useLocalImages = process.env.FIREBASE_IMAGE_STORAGE === 'local' || !this.bucket;

    if (!useLocalImages) {
      try {
        const objectName = `items/${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extensionFromMime(file.mimetype)}`;
        const downloadToken = crypto.randomUUID();
        const blob = this.bucket.file(objectName);

        await blob.save(file.buffer, {
          resumable: false,
          metadata: {
            contentType: file.mimetype,
            metadata: { firebaseStorageDownloadTokens: downloadToken },
          },
        });

        const encodedName = encodeURIComponent(objectName);
        return `https://firebasestorage.googleapis.com/v0/b/${this.bucket.name}/o/${encodedName}?alt=media&token=${downloadToken}`;
      } catch {
        // Fall back to local uploads/ if Firebase Storage (Blaze plan) is not enabled.
      }
    }

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extensionFromMime(file.mimetype)}`;
    const dest = path.join(this.uploadsDir, filename);
    fs.writeFileSync(dest, file.buffer);
    return `/uploads/${filename}`;
  }

  async deleteImage(imageUrl) {
    if (!imageUrl) return;
    if (imageUrl.startsWith('/uploads/') && this.uploadsDir) {
      const filename = path.basename(imageUrl);
      const fullPath = path.join(this.uploadsDir, filename);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
      return;
    }
    if (!imageUrl.includes('/o/') || !this.bucket) return;
    try {
      const match = /\/o\/([^?]+)/.exec(imageUrl);
      if (!match) return;
      const objectName = decodeURIComponent(match[1]);
      await this.bucket.file(objectName).delete({ ignoreNotFound: true });
    } catch {
      // Ignore cleanup errors so item deletion still completes.
    }
  }

  async createContactMessage(messageData) {
    const ref = this.db.collection('messages').doc();
    const record = {
      id: ref.id,
      ...messageData,
      createdAt: new Date().toISOString(),
    };
    await ref.set(record);
    return record;
  }

  async listAllUsers() {
    const snap = await this.db.collection('users').get();
    return snap.docs
      .map((doc) => {
        const { passwordHash, ...safe } = doc.data();
        return safe;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async listAllRequests() {
    const snap = await this.db.collection('requests').get();
    return snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async listContactMessages() {
    const snap = await this.db.collection('messages').get();
    return snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async deleteContactMessage(id) {
    const ref = this.db.collection('messages').doc(id);
    const existing = await ref.get();
    if (!existing.exists) return false;
    await ref.delete();
    return true;
  }

  async listBlogs() {
    const snap = await this.db.collection('blogs').orderBy('createdAt', 'desc').get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async getBlogById(id) {
    const doc = await this.db.collection('blogs').doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  async createBlog(blogData) {
    const now = new Date().toISOString();
    const ref = this.db.collection('blogs').doc();
    const record = {
      id: ref.id,
      ...blogData,
      createdAt: now,
      updatedAt: now,
    };
    await ref.set(record);
    return record;
  }

  async updateBlog(id, updates) {
    const ref = this.db.collection('blogs').doc(id);
    const existing = await ref.get();
    if (!existing.exists) return null;
    const merged = {
      ...existing.data(),
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await ref.set(merged, { merge: true });
    return merged;
  }

  async deleteBlog(id) {
    const ref = this.db.collection('blogs').doc(id);
    const existing = await ref.get();
    if (!existing.exists) return false;
    const blog = existing.data();
    await ref.delete();
    await this.deleteImage(blog.imageUrl);
    return true;
  }
}

export function createStore({ firebaseContext, dataDir, uploadsDir }) {
  if (firebaseContext.mode === 'firebase') {
    return new FirebaseStore({
      db: firebaseContext.db,
      bucket: firebaseContext.bucket,
      uploadsDir,
    });
  }
  return new LocalJsonStore({ dataDir, uploadsDir });
}
