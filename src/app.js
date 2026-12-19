'use strict';

const path = require('node:path');
const express = require('express');
const multer = require('multer');
const { openDb, publicDocument, seedIfEmpty } = require('./db');
const {
  CATEGORIES,
  ALLOWED_FILES,
  sha256Buffer,
  generateVerificationCode,
  generateRevokeKey,
  hashRevokeKey,
  verifyRevokeKey,
  simulatedAnchor,
  cleanText,
  isValidHash,
  normalizeCode,
} = require('./utils');

function securityHeaders(req, res, next) {
  res.set({
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  next();
}

/** Tiny in-memory fixed-window rate limiter (per IP). */
function rateLimit({ windowMs = 15 * 60 * 1000, max = 100 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    let entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      hits.set(key, entry);
    }
    entry.count += 1;
    res.set('X-RateLimit-Limit', String(max));
    res.set('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    if (entry.count > max) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi nanti. / Too many requests. Try again later.' });
    }
    return next();
  };
}

function validateUploadedFile(file) {
  if (!file) return 'File dokumen wajib diunggah. / A document file is required.';
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedMimes = ALLOWED_FILES[ext];
  if (!allowedMimes) {
    return `Tipe file tidak didukung (${ext || 'tanpa ekstensi'}). Gunakan PDF, gambar, DOC/DOCX, atau TXT. / Unsupported file type. Use PDF, image, DOC/DOCX, or TXT.`;
  }
  if (file.mimetype && file.mimetype !== 'application/octet-stream' && !allowedMimes.includes(file.mimetype)) {
    return 'Tipe MIME file tidak cocok dengan ekstensinya. / File MIME type does not match its extension.';
  }
  if (!file.buffer || file.buffer.length === 0) return 'File kosong. / The file is empty.';
  return null;
}

function createApp(options = {}) {
  const db = options.db || openDb(options.dbPath);
  if (options.seed !== false && process.env.SEED !== 'false') seedIfEmpty(db);

  const maxFileMb = Number(options.maxFileMb || process.env.MAX_FILE_MB || 10);
  const upload = multer({
    storage: multer.memoryStorage(), // hashed in memory; contents are never written to disk or DB
    limits: { fileSize: maxFileMb * 1024 * 1024, files: 1 },
  });

  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));
  app.use('/api', rateLimit({ max: 300 }));

  const writeLimiter = rateLimit({ max: 100 });
  const publicDir = path.join(__dirname, '..', 'public');

  const countFor = (id) =>
    db.prepare('SELECT COUNT(*) AS c FROM verification_log WHERE document_id = ?').get(id).c;

  const findByCode = (code) =>
    db.prepare('SELECT * FROM documents WHERE verification_code = ?').get(normalizeCode(code));
  const findByHash = (hash) =>
    db.prepare('SELECT * FROM documents WHERE document_hash = ?').get(String(hash).toLowerCase());

  function logVerification(documentId, method, result, hashPrefix) {
    db.prepare(
      'INSERT INTO verification_log (document_id, method, result, queried_hash_prefix) VALUES (?, ?, ?, ?)'
    ).run(documentId ?? null, method, result, hashPrefix ? String(hashPrefix).slice(0, 12) : null);
  }

  function verificationResponse(res, row, method, queriedHash) {
    if (!row) {
      logVerification(null, method, 'not_found', queriedHash);
      return res.json({
        result: 'not_found',
        label: { id: 'Tidak ditemukan', en: 'Not found' },
        document: null,
        queriedHash: queriedHash || null,
        message:
          'Hash dokumen ini tidak terdaftar di ChainlyVerify. / This document hash is not registered in ChainlyVerify.',
      });
    }
    const result = row.status === 'revoked' ? 'revoked' : 'verified';
    logVerification(row.id, method, result, row.document_hash);
    return res.json({
      result,
      label:
        result === 'verified'
          ? { id: 'Terverifikasi', en: 'Verified' }
          : { id: 'Dicabut', en: 'Revoked' },
      document: publicDocument(row, countFor(row.id)),
      queriedHash: queriedHash || row.document_hash,
    });
  }

  // ---------- API ----------
  app.get('/api/health', (req, res) => res.json({ ok: true, service: 'chainlyverify' }));

  app.post('/api/documents/register', writeLimiter, upload.single('file'), (req, res) => {
    const fileError = validateUploadedFile(req.file);
    if (fileError) return res.status(400).json({ error: fileError });

    const title = cleanText(req.body.title, 160);
    const issuer = cleanText(req.body.issuer, 160);
    const ownerName = cleanText(req.body.ownerName, 120) || null;
    const category = cleanText(req.body.category, 40);
    if (title.length < 3) return res.status(400).json({ error: 'Judul wajib diisi (min. 3 karakter). / Title is required (min. 3 characters).' });
    if (issuer.length < 2) return res.status(400).json({ error: 'Penerbit wajib diisi. / Issuer is required.' });
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `Kategori harus salah satu dari: ${CATEGORIES.join(', ')}.` });
    }

    const documentHash = sha256Buffer(req.file.buffer);
    // Buffer is dropped here; only the hash + metadata are persisted.
    const existing = findByHash(documentHash);
    if (existing) {
      return res.status(409).json({
        error: 'Dokumen dengan hash ini sudah terdaftar. / A document with this hash is already registered.',
        document: publicDocument(existing, countFor(existing.id)),
      });
    }

    let code = generateVerificationCode();
    while (findByCode(code)) code = generateVerificationCode();

    const revokeKey = generateRevokeKey();
    const sequence = db.prepare('SELECT COUNT(*) AS c FROM documents').get().c + 1;
    const anchor = simulatedAnchor({ verificationCode: code, documentHash, sequence });

    const info = db.prepare(`
      INSERT INTO documents
        (verification_code, document_hash, title, issuer, owner_name, category,
         file_name, file_size, mime_type, revoke_key_hash, simulated_tx_hash, simulated_block_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      code, documentHash, title, issuer, ownerName, category,
      cleanText(req.file.originalname, 200), req.file.size, req.file.mimetype,
      hashRevokeKey(revokeKey), anchor.txHash, anchor.blockNumber
    );

    const row = db.prepare('SELECT * FROM documents WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({
      document: publicDocument(row, 0),
      revokeKey, // shown exactly once; only its scrypt hash is stored
      revokeKeyNotice:
        'Simpan kunci pencabutan ini sekarang — hanya ditampilkan sekali. / Save this revoke key now — it is shown only once.',
      anchorNotice:
        'Anchoring Ethereum Sepolia di sini adalah SIMULASI lokal, bukan transaksi blockchain nyata. / Ethereum Sepolia anchoring here is a local SIMULATION, not a real blockchain transaction.',
    });
  });

  // Verify by file upload (multipart) OR by code/hash (JSON or form fields).
  app.post('/api/verify', writeLimiter, (req, res, next) => {
    if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
      return upload.single('file')(req, res, next);
    }
    return next();
  }, (req, res) => {
    if (req.file) {
      const fileError = validateUploadedFile(req.file);
      if (fileError) return res.status(400).json({ error: fileError });
      const hash = sha256Buffer(req.file.buffer);
      return verificationResponse(res, findByHash(hash), 'file', hash);
    }
    const query = cleanText(req.body?.query || req.body?.code || req.body?.hash || '', 200);
    if (!query) {
      return res.status(400).json({ error: 'Unggah file, atau isi kode verifikasi / hash SHA-256. / Upload a file, or provide a verification code / SHA-256 hash.' });
    }
    if (isValidHash(query)) {
      return verificationResponse(res, findByHash(query), 'hash', query.toLowerCase());
    }
    return verificationResponse(res, findByCode(query), 'code', null);
  });

  app.get('/api/documents', (req, res) => {
    const q = cleanText(req.query.q || '', 120);
    const category = cleanText(req.query.category || '', 40);
    const status = cleanText(req.query.status || '', 20);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const offset = Math.max(0, Number(req.query.offset) || 0);

    const where = [];
    const params = [];
    if (q) {
      where.push('(title LIKE ? OR issuer LIKE ? OR verification_code LIKE ? OR document_hash LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (CATEGORIES.includes(category)) { where.push('category = ?'); params.push(category); }
    if (['active', 'revoked'].includes(status)) { where.push('status = ?'); params.push(status); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const total = db.prepare(`SELECT COUNT(*) AS c FROM documents ${whereSql}`).get(...params).c;
    const rows = db.prepare(`
      SELECT d.*, (SELECT COUNT(*) FROM verification_log v WHERE v.document_id = d.id) AS verification_count
      FROM documents d ${whereSql}
      ORDER BY d.created_at DESC, d.id DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    res.json({ total, limit, offset, documents: rows.map((r) => publicDocument(r)) });
  });

  app.get('/api/documents/:code', (req, res) => {
    const row = findByCode(req.params.code) || (isValidHash(req.params.code) ? findByHash(req.params.code) : null);
    if (!row) return res.status(404).json({ error: 'Dokumen tidak ditemukan. / Document not found.' });
    return res.json({ document: publicDocument(row, countFor(row.id)) });
  });

  app.post('/api/documents/:code/revoke', writeLimiter, (req, res) => {
    const row = findByCode(req.params.code);
    if (!row) return res.status(404).json({ error: 'Dokumen tidak ditemukan. / Document not found.' });
    const revokeKey = typeof req.body?.revokeKey === 'string' ? req.body.revokeKey.trim() : '';
    if (!revokeKey) return res.status(400).json({ error: 'Kunci pencabutan wajib diisi. / Revoke key is required.' });
    if (!verifyRevokeKey(revokeKey, row.revoke_key_hash)) {
      return res.status(401).json({ error: 'Kunci pencabutan salah. / Invalid revoke key.' });
    }
    if (row.status === 'revoked') {
      return res.status(409).json({ error: 'Dokumen ini sudah dicabut. / This document is already revoked.' });
    }
    const reason = cleanText(req.body?.reason || '', 300) || null;
    db.prepare(
      "UPDATE documents SET status = 'revoked', revoke_reason = ?, revoked_at = datetime('now') WHERE id = ?"
    ).run(reason, row.id);
    const updated = db.prepare('SELECT * FROM documents WHERE id = ?').get(row.id);
    return res.json({ document: publicDocument(updated, countFor(row.id)) });
  });

  app.get('/api/stats', (req, res) => {
    const totalDocuments = db.prepare('SELECT COUNT(*) AS c FROM documents').get().c;
    const totalVerifications = db.prepare('SELECT COUNT(*) AS c FROM verification_log').get().c;
    const byCategoryRows = db.prepare(
      'SELECT category, COUNT(*) AS c FROM documents GROUP BY category'
    ).all();
    const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    byCategoryRows.forEach((r) => { byCategory[r.category] = r.c; });
    const byStatusRows = db.prepare('SELECT status, COUNT(*) AS c FROM documents GROUP BY status').all();
    const byStatus = { active: 0, revoked: 0 };
    byStatusRows.forEach((r) => { byStatus[r.status] = r.c; });
    const byResultRows = db.prepare('SELECT result, COUNT(*) AS c FROM verification_log GROUP BY result').all();
    const byResult = { verified: 0, not_found: 0, revoked: 0 };
    byResultRows.forEach((r) => { byResult[r.result] = r.c; });

    // Anonymized recent activity: result, method, hash prefix, category only.
    const recentActivity = db.prepare(`
      SELECT v.method, v.result, v.queried_hash_prefix, v.created_at, d.category
      FROM verification_log v LEFT JOIN documents d ON d.id = v.document_id
      ORDER BY v.id DESC LIMIT 10
    `).all().map((r) => ({
      method: r.method,
      result: r.result,
      hashPrefix: r.queried_hash_prefix,
      category: r.category || null,
      at: r.created_at,
    }));

    res.json({ totalDocuments, totalVerifications, byCategory, byStatus, byResult, recentActivity });
  });

  // ---------- Pages ----------
  app.use(express.static(publicDir, { index: 'index.html', maxAge: '1h' }));
  app.get('/verify/:code', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint tidak ditemukan. / Endpoint not found.' });
    return res.sendFile(path.join(publicDir, 'index.html'));
  });

  // Multer / body errors -> JSON, never stack traces.
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: `File terlalu besar (maks. ${maxFileMb} MB). / File too large (max ${maxFileMb} MB).` });
    }
    if (err instanceof multer.MulterError) return res.status(400).json({ error: err.message });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON tidak valid. / Invalid JSON.' });
    return res.status(500).json({ error: 'Kesalahan server. / Server error.' });
  });

  app.locals.db = db;
  return app;
}

module.exports = { createApp, rateLimit, validateUploadedFile };
