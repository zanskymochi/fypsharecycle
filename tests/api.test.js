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

    const itemRes = await fetch(`${baseUrl}/api/items/${createdItemId}`);
    const itemBody = await itemRes.json();
    assert.equal(itemBody.item.status, 'Ditempah');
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
});
