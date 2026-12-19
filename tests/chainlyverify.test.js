'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { sha256Buffer, hashRevokeKey, verifyRevokeKey } = require('../src/utils');

let server;
let base;

test.before(async () => {
  const app = createApp({ dbPath: ':memory:', seed: false });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

function fileForm(content, name, type, fields = {}) {
  const form = new FormData();
  form.append('file', new Blob([content], { type }), name);
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  return form;
}

async function register(content = 'Dokumen contoh ChainlyVerify v1') {
  const res = await fetch(`${base}/api/documents/register`, {
    method: 'POST',
    body: fileForm(content, 'sertifikat.txt', 'text/plain', {
      title: 'Sertifikat Contoh Uji',
      issuer: 'Lembaga Uji (fiktif)',
      ownerName: 'Peserta Uji',
      category: 'Sertifikat',
    }),
  });
  return { res, data: await res.json() };
}

test('hash correctness: SHA-256 of known input', () => {
  // Well-known SHA-256 test vector for "abc".
  assert.equal(
    sha256Buffer(Buffer.from('abc')),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256Buffer(Buffer.from('')),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
});

test('revoke key hashing round-trip (scrypt, salted)', () => {
  const stored = hashRevokeKey('cvr_secret-example');
  assert.match(stored, /^scrypt:[a-f0-9]+:[a-f0-9]+$/);
  assert.equal(verifyRevokeKey('cvr_secret-example', stored), true);
  assert.equal(verifyRevokeKey('cvr_wrong', stored), false);
  assert.notEqual(hashRevokeKey('cvr_secret-example'), stored); // salted
});

test('register + verify same file -> Terverifikasi', async () => {
  const { res, data } = await register();
  assert.equal(res.status, 201);
  assert.match(data.document.verificationCode, /^CV-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(data.document.documentHash, sha256Buffer(Buffer.from('Dokumen contoh ChainlyVerify v1')));
  assert.equal(data.document.status, 'active');
  assert.equal(data.document.anchor.simulated, true);
  assert.match(data.document.anchor.txHash, /^0x[a-f0-9]{64}$/);
  assert.ok(data.revokeKey.startsWith('cvr_'));
  assert.equal(data.document.revoke_key_hash, undefined, 'revoke hash must never leak');

  // Verify by uploading the same file.
  const vRes = await fetch(`${base}/api/verify`, {
    method: 'POST',
    body: fileForm('Dokumen contoh ChainlyVerify v1', 'sertifikat.txt', 'text/plain'),
  });
  const v = await vRes.json();
  assert.equal(v.result, 'verified');
  assert.equal(v.label.id, 'Terverifikasi');
  assert.equal(v.document.verificationCode, data.document.verificationCode);
  assert.equal(v.document.issuer, 'Lembaga Uji (fiktif)');
  assert.ok(v.document.verificationCount >= 1);

  // Verify by code and by hash.
  for (const query of [data.document.verificationCode, data.document.documentHash]) {
    const r = await fetch(`${base}/api/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    assert.equal((await r.json()).result, 'verified');
  }

  // Duplicate registration of the same hash -> 409.
  const dup = await register();
  assert.equal(dup.res.status, 409);
});

test('modified file -> Tidak ditemukan', async () => {
  const res = await fetch(`${base}/api/verify`, {
    method: 'POST',
    body: fileForm('Dokumen contoh ChainlyVerify v1 — diubah satu kata', 'sertifikat.txt', 'text/plain'),
  });
  const data = await res.json();
  assert.equal(data.result, 'not_found');
  assert.equal(data.label.id, 'Tidak ditemukan');
  assert.equal(data.document, null);
});

test('validation: unsupported type and bad category rejected', async () => {
  const badType = await fetch(`${base}/api/documents/register`, {
    method: 'POST',
    body: fileForm('MZ', 'program.exe', 'application/octet-stream', {
      title: 'Judul Uji', issuer: 'Penerbit Uji', category: 'Sertifikat',
    }),
  });
  assert.equal(badType.status, 400);

  const badCategory = await fetch(`${base}/api/documents/register`, {
    method: 'POST',
    body: fileForm('isi lain', 'dok.txt', 'text/plain', {
      title: 'Judul Uji', issuer: 'Penerbit Uji', category: 'BukanKategori',
    }),
  });
  assert.equal(badCategory.status, 400);
});

test('revoke flow: wrong key 401, correct key revokes, verify shows Dicabut', async () => {
  const { data } = await register('Dokumen yang akan dicabut');
  const code = data.document.verificationCode;

  const wrong = await fetch(`${base}/api/documents/${code}/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revokeKey: 'cvr_salah' }),
  });
  assert.equal(wrong.status, 401);

  const ok = await fetch(`${base}/api/documents/${code}/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revokeKey: data.revokeKey, reason: 'Uji pencabutan' }),
  });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).document.status, 'revoked');

  const again = await fetch(`${base}/api/documents/${code}/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revokeKey: data.revokeKey }),
  });
  assert.equal(again.status, 409);

  const v = await fetch(`${base}/api/verify`, {
    method: 'POST',
    body: fileForm('Dokumen yang akan dicabut', 'dok.txt', 'text/plain'),
  });
  const vData = await v.json();
  assert.equal(vData.result, 'revoked');
  assert.equal(vData.label.id, 'Dicabut');
});

test('registry explorer + stats', async () => {
  const list = await (await fetch(`${base}/api/documents?category=Sertifikat`)).json();
  assert.ok(list.total >= 2);
  assert.ok(list.documents.every((d) => d.category === 'Sertifikat'));
  assert.ok(list.documents.every((d) => !('revoke_key_hash' in d)));

  const stats = await (await fetch(`${base}/api/stats`)).json();
  assert.equal(stats.totalDocuments, 2);
  assert.equal(stats.byCategory.Sertifikat, 2);
  assert.equal(stats.byStatus.active, 1);
  assert.equal(stats.byStatus.revoked, 1);
  assert.ok(stats.totalVerifications >= 5);
  assert.ok(stats.byResult.verified >= 3);
  assert.ok(stats.byResult.not_found >= 1);
  assert.ok(stats.byResult.revoked >= 1);
  assert.ok(Array.isArray(stats.recentActivity) && stats.recentActivity.length > 0);
  // Anonymized: no owner names / titles in activity feed.
  assert.ok(stats.recentActivity.every((a) => !('ownerName' in a) && !('title' in a)));
});

test('seeded app ships ~10 fictional documents', async () => {
  const app = createApp({ dbPath: ':memory:', seed: true });
  const srv = app.listen(0);
  await new Promise((resolve) => srv.once('listening', resolve));
  try {
    const stats = await (await fetch(`http://127.0.0.1:${srv.address().port}/api/stats`)).json();
    assert.equal(stats.totalDocuments, 10);
    assert.ok(stats.totalVerifications >= 10);
    assert.equal(stats.byStatus.revoked, 1);
  } finally {
    srv.close();
  }
});

test('security headers present', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.ok(res.headers.get('content-security-policy'));
});
