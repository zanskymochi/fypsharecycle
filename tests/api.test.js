import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';

describe('ShareCycle API (mod tempatan)', () => {
  let server;
  let baseUrl;
  let tempDir;
  let ownerToken;
  let requesterToken;
  let createdItemId;
  let createdRequestId;

  before(async () => {
    process.env.NODE_ENV = 'test';
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sharecycle-test-'));
    const { app } = createApp({
      storageMode: 'local',
      dataDir: path.join(tempDir, 'data'),
      uploadsDir: path.join(tempDir, 'uploads'),
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('GET /api/health melaporkan mod tempatan aktif', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.mode, 'local');
  });

  it('mendaftar dua akaun pengguna dan memulangkan token', async () => {
    const resOwner = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aina Rahman',
        email: 'aina@example.com',
        password: 'password123',
        area: 'Shah Alam, Selangor',
      }),
    });
    assert.equal(resOwner.status, 201);
    const ownerBody = await resOwner.json();
    ownerToken = ownerBody.token;
    assert.equal(ownerBody.user.name, 'Aina Rahman');

    const resReq = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Hafiz Ismail',
        email: 'hafiz@example.com',
        password: 'password123',
        area: 'Klang, Selangor',
      }),
    });
    assert.equal(resReq.status, 201);
    const reqBody = await resReq.json();
    requesterToken = reqBody.token;
  });

  it('mencipta, menapis, dan membaca iklan barangan percuma', async () => {
    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        title: 'Rak buku kayu 3 tingkat',
        description: 'Rak buku terpakai dalam keadaan kukuh, ada sedikit calar di bahagian tepi.',
        category: 'Perabot',
        condition: 'Baik',
        area: 'Shah Alam, Selangor',
        pickupNotes: 'Ambil sendiri pada hujung minggu',
      }),
    });
    assert.equal(createRes.status, 201);
    const { item } = await createRes.json();
    createdItemId = item.id;
    assert.equal(item.status, 'Tersedia');

    const listRes = await fetch(`${baseUrl}/api/items?category=Perabot&q=rak`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.items.length, 1);
    assert.equal(listBody.items[0].id, createdItemId);
  });

  it('menghalang pengguna lain menyunting atau memadam iklan milik pemilik', async () => {
    const res = await fetch(`${baseUrl}/api/items/${createdItemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${requesterToken}` },
    });
    assert.equal(res.status, 403);
  });

  it('memproses permohonan ambil barang dan menukar status kepada Ditempah apabila diterima', async () => {
    const reqRes = await fetch(`${baseUrl}/api/items/${createdItemId}/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${requesterToken}`,
      },
      body: JSON.stringify({
        contactInfo: '012-3456789',
        message: 'Saya boleh datang ambil hari Ahad jam 10 pagi.',
      }),
    });
    assert.equal(reqRes.status, 201);
    const reqBody = await reqRes.json();
    createdRequestId = reqBody.request.id;
    assert.equal(reqBody.request.status, 'Menunggu');

    const approveRes = await fetch(`${baseUrl}/api/requests/${createdRequestId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ status: 'Diterima' }),
    });
    assert.equal(approveRes.status, 200);

    const itemRes = await fetch(`${baseUrl}/api/items/${createdItemId}`, {
      headers: { Authorization: `Bearer ${requesterToken}` },
    });
    const itemBody = await itemRes.json();
    assert.equal(itemBody.item.status, 'Ditempah');
    assert.equal(itemBody.ownerContact.name, 'Aina Rahman');
    assert.equal(itemBody.ownerContact.email, 'aina@example.com');

    const guestRes = await fetch(`${baseUrl}/api/items/${createdItemId}`);
    const guestBody = await guestRes.json();
    assert.equal(guestBody.ownerContact, null);
  });

  it('memadam iklan oleh pemilik asal', async () => {
    const delRes = await fetch(`${baseUrl}/api/items/${createdItemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(delRes.status, 200);

    const checkRes = await fetch(`${baseUrl}/api/items/${createdItemId}`);
    assert.equal(checkRes.status, 404);
  });

  it('menyimpan mesej daripada borang Hubungi Kami', async () => {
    const contactRes = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siti Nurhaliza',
        email: 'siti@example.com',
        subject: 'Cadangan kategori baharu',
        message: 'Boleh tambah kawasan komuniti di sekitar Putrajaya?',
      }),
    });
    assert.equal(contactRes.status, 201);
    const body = await contactRes.json();
    assert.equal(body.record.subject, 'Cadangan kategori baharu');
  });

  it('mengemas kini profil pengguna dan memaparkan profil awam tanpa mendedahkan e-mel', async () => {
    const updateRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        name: 'Aina Rahman',
        area: 'Subang Jaya, Selangor',
        phone: '012-9988776',
        bio: 'Suka berkongsi buku dan barangan rumah terpakai.',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updatedBody = await updateRes.json();
    assert.equal(updatedBody.user.area, 'Subang Jaya, Selangor');
    assert.equal(updatedBody.user.bio, 'Suka berkongsi buku dan barangan rumah terpakai.');

    const pubRes = await fetch(`${baseUrl}/api/auth/users/${encodeURIComponent(updatedBody.user.uid)}`);
    assert.equal(pubRes.status, 200);
    const pubBody = await pubRes.json();
    assert.equal(pubBody.profile.name, 'Aina Rahman');
    assert.equal(pubBody.profile.email, undefined);
    assert.equal(pubBody.profile.phone, undefined);

    const form = new FormData();
    form.append('name', 'Aina Rahman');
    form.append('image', new Blob([Buffer.from('fake-png-bytes')], { type: 'image/png' }), 'avatar.png');
    const avatarRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: form,
    });
    assert.equal(avatarRes.status, 200);
    const avatarBody = await avatarRes.json();
    assert.ok(avatarBody.user.avatarUrl.startsWith('/uploads/'));
  });

  it('menghalang pengguna biasa mengakses API admin dan membenarkan admin mengurus data', async () => {
    const deniedRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${requesterToken}` },
    });
    assert.equal(deniedRes.status, 403);

    process.env.ADMIN_EMAILS = 'admin.test@sharecycle.my';
    const adminReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Pentadbir Utama',
        email: 'admin.test@sharecycle.my',
        password: 'password123',
      }),
    });
    assert.equal(adminReg.status, 201);
    const { token: adminToken } = await adminReg.json();

    const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(overviewRes.status, 200);
    const overview = await overviewRes.json();
    assert.ok(overview.users.length >= 3);
    assert.equal(overview.messages.length, 1);

    const msgId = overview.messages[0].id;
    const delMsgRes = await fetch(`${baseUrl}/api/admin/messages/${encodeURIComponent(msgId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delMsgRes.status, 200);

    const denyBlogRes = await fetch(`${baseUrl}/api/admin/blogs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${requesterToken}`,
      },
      body: JSON.stringify({
        title: 'Ujian Pengguna Biasa',
        summary: 'Pengguna biasa tidak boleh mencipta blog.',
        content: 'Kandungan ini sepatutnya ditolak oleh pelayan dengan 403.',
      }),
    });
    assert.equal(denyBlogRes.status, 403);

    const createBlogRes = await fetch(`${baseUrl}/api/admin/blogs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Jelajah Kampus ShareCycle',
        location: 'Bangi',
        eventDate: '1 Dis 2026',
        summary: 'Aktiviti pengumpulan barangan terpakai bersama pelajar.',
        content: 'Aktiviti bermula pada jam 9 pagi dengan sambutan menggalakkan daripada pelajar.',
      }),
    });
    assert.equal(createBlogRes.status, 201);
    const createdBlog = await createBlogRes.json();

    const publicBlogsRes = await fetch(`${baseUrl}/api/blogs`);
    assert.equal(publicBlogsRes.status, 200);
    const publicBlogs = await publicBlogsRes.json();
    assert.equal(publicBlogs.blogs.length, 1);
    assert.equal(publicBlogs.blogs[0].title, 'Jelajah Kampus ShareCycle');

    const delBlogRes = await fetch(`${baseUrl}/api/admin/blogs/${encodeURIComponent(createdBlog.blog.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delBlogRes.status, 200);
  });
});
