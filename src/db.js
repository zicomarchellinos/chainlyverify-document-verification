'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const {
  sha256Text,
  hashRevokeKey,
  generateRevokeKey,
  simulatedAnchor,
} = require('./utils');

function openDb(dbPath) {
  const resolved = dbPath || process.env.DB_PATH || path.join(__dirname, '..', 'data', 'chainlyverify.db');
  if (resolved !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(resolved)), { recursive: true });
  }
  const db = new DatabaseSync(resolved);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      verification_code TEXT NOT NULL UNIQUE,
      document_hash TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      owner_name TEXT,
      category TEXT NOT NULL CHECK (category IN ('Sertifikat','Ijazah','Kontrak','Lainnya')),
      file_name TEXT,
      file_size INTEGER,
      mime_type TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
      revoke_key_hash TEXT NOT NULL,
      revoke_reason TEXT,
      revoked_at TEXT,
      simulated_tx_hash TEXT NOT NULL,
      simulated_block_number INTEGER NOT NULL,
      anchor_network TEXT NOT NULL DEFAULT 'Ethereum Sepolia (simulation)',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);
    CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
    CREATE TABLE IF NOT EXISTS verification_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER REFERENCES documents(id) ON DELETE SET NULL,
      method TEXT NOT NULL CHECK (method IN ('file','code','hash')),
      result TEXT NOT NULL CHECK (result IN ('verified','not_found','revoked')),
      queried_hash_prefix TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_verification_log_document ON verification_log(document_id);
    CREATE INDEX IF NOT EXISTS idx_verification_log_created ON verification_log(created_at);
  `);
  return db;
}

/** Public view of a document row. Never expose revoke_key_hash. */
function publicDocument(row, verificationCount) {
  if (!row) return null;
  return {
    id: row.id,
    verificationCode: row.verification_code,
    documentHash: row.document_hash,
    title: row.title,
    issuer: row.issuer,
    ownerName: row.owner_name || null,
    category: row.category,
    fileName: row.file_name || null,
    fileSize: row.file_size ?? null,
    mimeType: row.mime_type || null,
    status: row.status,
    registeredAt: row.created_at,
    revokedAt: row.revoked_at || null,
    revokeReason: row.status === 'revoked' ? row.revoke_reason || null : null,
    verificationCount: verificationCount ?? row.verification_count ?? 0,
    anchor: {
      network: row.anchor_network,
      simulated: true,
      txHash: row.simulated_tx_hash,
      blockNumber: row.simulated_block_number,
    },
    verifyPath: `/verify/${row.verification_code}`,
  };
}

const SAMPLE_DOCUMENTS = [
  ['Sertifikat Pelatihan Keamanan Siber Dasar', 'Lembaga Pelatihan Nusantara (fiktif)', 'Peserta Contoh A', 'Sertifikat', 'sertifikat-keamanan-siber.pdf'],
  ['Ijazah Sarjana Sistem Informasi', 'Universitas Contoh Indonesia (fiktif)', 'Lulusan Contoh B', 'Ijazah', 'ijazah-sarjana.pdf'],
  ['Kontrak Kerja Sama Pengembangan Aplikasi', 'PT Teknologi Contoh (fiktif)', null, 'Kontrak', 'kontrak-kerja-sama.pdf'],
  ['Sertifikat Kompetensi Administrasi Data', 'Badan Sertifikasi Contoh (fiktif)', 'Peserta Contoh C', 'Sertifikat', 'sertifikat-administrasi-data.pdf'],
  ['Ijazah Diploma Teknik Informatika', 'Politeknik Contoh Nusantara (fiktif)', 'Lulusan Contoh D', 'Ijazah', 'ijazah-diploma.pdf'],
  ['Perjanjian Layanan Cloud Terkelola', 'PT Awan Contoh (fiktif)', null, 'Kontrak', 'perjanjian-cloud.docx'],
  ['Sertifikat Webinar Kecerdasan Buatan', 'Komunitas Belajar Contoh (fiktif)', 'Peserta Contoh E', 'Sertifikat', 'sertifikat-webinar-ai.pdf'],
  ['Surat Keterangan Magang', 'Perusahaan Contoh Sejahtera (fiktif)', 'Peserta Magang Contoh F', 'Lainnya', 'surat-keterangan-magang.pdf'],
  ['Kontrak Sewa Ruang Kantor', 'Pengelola Gedung Contoh (fiktif)', null, 'Kontrak', 'kontrak-sewa-kantor.pdf'],
  ['Piagam Penghargaan Inovasi Layanan', 'Forum Inovasi Contoh (fiktif)', 'Tim Contoh G', 'Lainnya', 'piagam-inovasi.pdf'],
];

/** Insert ~10 clearly fictional samples + a verification log, only when empty. */
function seedIfEmpty(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM documents').get();
  if (count > 0) return { seeded: false, documents: count };

  const insertDoc = db.prepare(`
    INSERT INTO documents
      (verification_code, document_hash, title, issuer, owner_name, category,
       file_name, file_size, mime_type, status, revoke_key_hash, revoke_reason,
       revoked_at, simulated_tx_hash, simulated_block_number, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);
  const insertLog = db.prepare(`
    INSERT INTO verification_log (document_id, method, result, queried_hash_prefix, created_at)
    VALUES (?, ?, ?, ?, datetime('now', ?))
  `);

  const ids = [];
  SAMPLE_DOCUMENTS.forEach(([title, issuer, owner, category, fileName], i) => {
    const code = `CV-DEMO-${String(i + 1).padStart(4, '0')}`;
    // Hash of a fictional text payload — no real document content exists.
    const hash = sha256Text(`ChainlyVerify fictional sample document ${i + 1}: ${title} | ${issuer}`);
    const anchor = simulatedAnchor({ verificationCode: code, documentHash: hash, sequence: i + 1 });
    const revoked = i === 5; // one revoked sample so the revoked state is visible
    const info = insertDoc.run(
      code, hash, title, issuer, owner, category,
      fileName, 120_000 + i * 17_531, fileName.endsWith('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf',
      revoked ? 'revoked' : 'active',
      hashRevokeKey(generateRevokeKey()), // random + discarded: samples cannot be revoked via UI
      revoked ? 'Contoh dokumen yang dicabut (data fiktif).' : null,
      revoked ? new Date(Date.now() - 2 * 86400e3).toISOString() : null,
      anchor.txHash, anchor.blockNumber,
      `-${30 - i * 3} days`
    );
    ids.push({ id: Number(info.lastInsertRowid), hash, revoked });
  });

  const methods = ['file', 'code', 'hash'];
  for (let i = 0; i < 18; i += 1) {
    const doc = ids[i % ids.length];
    const result = doc.revoked ? 'revoked' : 'verified';
    insertLog.run(doc.id, methods[i % 3], result, doc.hash.slice(0, 12), `-${18 - i} hours`);
  }
  // A few not-found attempts (anonymized hash prefixes only).
  for (let i = 0; i < 3; i += 1) {
    insertLog.run(null, 'file', 'not_found', sha256Text(`unknown sample ${i}`).slice(0, 12), `-${5 - i} hours`);
  }
  return { seeded: true, documents: SAMPLE_DOCUMENTS.length };
}

module.exports = { openDb, publicDocument, seedIfEmpty, SAMPLE_DOCUMENTS };
