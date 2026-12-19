'use strict';

const I18N = {
  id: {
    navRegister: 'Daftarkan', navVerify: 'Verifikasi', navRegistry: 'Registry', navStats: 'Statistik', navRevoke: 'Cabut',
    heroEyebrow: 'Hash SHA-256 · Tanpa menyimpan file · Anchor Sepolia (simulasi)',
    heroTitle: 'Buktikan dokumen itu asli, tanpa mengunggah isinya.',
    heroSub: 'Daftarkan sidik jari digital (hash SHA-256) dokumen Anda. Siapa pun dapat memverifikasi file yang sama persis — satu karakter berubah, hash-nya berbeda total. Isi file tidak pernah disimpan di server.',
    heroCtaRegister: 'Daftarkan dokumen', heroCtaVerify: 'Verifikasi dokumen',
    statDocs: 'Dokumen terdaftar', statVerifs: 'Total verifikasi', statActive: 'Dokumen aktif', statRevoked: 'Dicabut',
    registerTitle: 'Daftarkan dokumen',
    registerSub: 'File di-hash di memori server lalu dibuang. Yang disimpan hanya hash + metadata. Format: PDF, gambar, DOC/DOCX, TXT (maks. 10 MB).',
    fieldFile: 'File dokumen', fieldTitle: 'Judul dokumen', fieldIssuer: 'Penerbit',
    fieldOwner: 'Nama pemilik (opsional)', fieldCategory: 'Kategori',
    registerBtn: 'Hitung hash & daftarkan',
    verifyTitle: 'Verifikasi dokumen',
    verifySub: 'Unggah file yang sama persis, atau masukkan kode verifikasi / hash SHA-256.',
    verifyByFile: 'Verifikasi lewat file', verifyFileBtn: 'Verifikasi file', or: 'atau',
    verifyByCode: 'Kode verifikasi / hash SHA-256', verifyCodeBtn: 'Cek',
    registryTitle: 'Registry publik',
    registrySub: 'Hanya hash dan metadata yang tampil — isi dokumen tidak pernah ada di sini. Data contoh bersifat fiktif.',
    search: 'Cari judul, penerbit, kode, atau hash', allCategories: 'Semua', searchBtn: 'Cari',
    statsTitle: 'Statistik', byCategory: 'Dokumen per kategori',
    recentActivity: 'Aktivitas verifikasi terakhir (anonim)',
    revokeTitle: 'Cabut dokumen',
    revokeSub: 'Gunakan kunci pencabutan rahasia yang diterbitkan sekali saat pendaftaran. Dokumen yang dicabut tetap tercatat, dengan status “Dicabut”.',
    fieldCode: 'Kode verifikasi', fieldRevokeKey: 'Kunci pencabutan', fieldReason: 'Alasan (opsional)',
    revokeBtn: 'Cabut dokumen',
    howTitle: 'Cara kerja',
    how1: 'File Anda di-hash dengan SHA-256 di memori server, lalu isinya dibuang — tidak disimpan.',
    how2: 'Hash + metadata dicatat di registry dan mendapat kode verifikasi serta tautan berbagi.',
    how3: 'Setiap pendaftaran di-anchor ke Ethereum Sepolia dalam mode SIMULASI lokal (tx hash & nomor blok contoh). Kontrak Solidity asli tersedia di folder contracts/.',
    how4: 'Verifikasi meng-hash ulang file dan membandingkannya. Sama persis = Terverifikasi. Berbeda = Tidak ditemukan.',
    footer: 'ChainlyVerify — anchoring Ethereum Sepolia adalah simulasi lokal, bukan transaksi blockchain nyata. Dokumen contoh bersifat fiktif.',
    // dynamic
    verified: 'Terverifikasi', notFound: 'Tidak ditemukan', revoked: 'Dicabut', active: 'Aktif',
    registered: 'Dokumen terdaftar', code: 'Kode verifikasi', hash: 'Hash SHA-256', title: 'Judul',
    issuer: 'Penerbit', owner: 'Pemilik', category: 'Kategori', registeredAt: 'Terdaftar pada',
    status: 'Status', verifications: 'Jumlah verifikasi', verifyLink: 'Tautan verifikasi',
    copy: 'Salin', copied: 'Tersalin!', patternCaption: 'Pola gaya-QR (sidik jari visual dari kode, bukan QR yang dapat dipindai)',
    revokeKeyTitle: 'Kunci pencabutan — simpan sekarang, hanya ditampilkan sekali:',
    simTx: 'Tx hash (simulasi Sepolia)', simBlock: 'Blok (simulasi)', simulation: 'Simulasi',
    loading: 'Memproses…', emptyRegistry: 'Tidak ada dokumen yang cocok.',
    revokedOk: 'Dokumen berhasil dicabut.', verifyThis: 'Verifikasi',
    categories: { Sertifikat: 'Sertifikat', Ijazah: 'Ijazah', Kontrak: 'Kontrak', Lainnya: 'Lainnya' },
    methods: { file: 'file', code: 'kode', hash: 'hash' },
  },
  en: {
    navRegister: 'Register', navVerify: 'Verify', navRegistry: 'Registry', navStats: 'Statistics', navRevoke: 'Revoke',
    heroEyebrow: 'SHA-256 hash · No file storage · Sepolia anchor (simulation)',
    heroTitle: 'Prove a document is genuine, without uploading its contents.',
    heroSub: 'Register your document\u2019s digital fingerprint (SHA-256 hash). Anyone can verify the exact same file — change one character and the hash changes completely. File contents are never stored on the server.',
    heroCtaRegister: 'Register a document', heroCtaVerify: 'Verify a document',
    statDocs: 'Registered documents', statVerifs: 'Total verifications', statActive: 'Active documents', statRevoked: 'Revoked',
    registerTitle: 'Register a document',
    registerSub: 'The file is hashed in server memory, then discarded. Only the hash + metadata are stored. Formats: PDF, image, DOC/DOCX, TXT (max 10 MB).',
    fieldFile: 'Document file', fieldTitle: 'Document title', fieldIssuer: 'Issuer',
    fieldOwner: 'Owner name (optional)', fieldCategory: 'Category',
    registerBtn: 'Hash & register',
    verifyTitle: 'Verify a document',
    verifySub: 'Upload the exact same file, or enter a verification code / SHA-256 hash.',
    verifyByFile: 'Verify by file', verifyFileBtn: 'Verify file', or: 'or',
    verifyByCode: 'Verification code / SHA-256 hash', verifyCodeBtn: 'Check',
    registryTitle: 'Public registry',
    registrySub: 'Only hashes and metadata are shown — document contents never live here. Sample data is fictional.',
    search: 'Search title, issuer, code, or hash', allCategories: 'All', searchBtn: 'Search',
    statsTitle: 'Statistics', byCategory: 'Documents by category',
    recentActivity: 'Recent verification activity (anonymized)',
    revokeTitle: 'Revoke a document',
    revokeSub: 'Use the secret revoke key issued once at registration. A revoked document stays on record with “Revoked” status.',
    fieldCode: 'Verification code', fieldRevokeKey: 'Revoke key', fieldReason: 'Reason (optional)',
    revokeBtn: 'Revoke document',
    howTitle: 'How it works',
    how1: 'Your file is hashed with SHA-256 in server memory, then its contents are discarded — never stored.',
    how2: 'The hash + metadata are recorded in the registry with a verification code and a shareable link.',
    how3: 'Each registration is anchored to Ethereum Sepolia in local SIMULATION mode (sample tx hash & block number). A real Solidity contract is in contracts/.',
    how4: 'Verification re-hashes the file and compares. Exact match = Verified. Different = Not found.',
    footer: 'ChainlyVerify — Ethereum Sepolia anchoring is a local simulation, not a real blockchain transaction. Sample documents are fictional.',
    verified: 'Verified', notFound: 'Not found', revoked: 'Revoked', active: 'Active',
    registered: 'Document registered', code: 'Verification code', hash: 'SHA-256 hash', title: 'Title',
    issuer: 'Issuer', owner: 'Owner', category: 'Category', registeredAt: 'Registered on',
    status: 'Status', verifications: 'Verification count', verifyLink: 'Verify link',
    copy: 'Copy', copied: 'Copied!', patternCaption: 'QR-style pattern (visual fingerprint of the code, not a scannable QR)',
    revokeKeyTitle: 'Revoke key — save it now, it is shown only once:',
    simTx: 'Tx hash (Sepolia simulation)', simBlock: 'Block (simulation)', simulation: 'Simulation',
    loading: 'Working…', emptyRegistry: 'No matching documents.',
    revokedOk: 'Document revoked successfully.', verifyThis: 'Verify',
    categories: { Sertifikat: 'Certificate', Ijazah: 'Diploma', Kontrak: 'Contract', Lainnya: 'Other' },
    methods: { file: 'file', code: 'code', hash: 'hash' },
  },
};

let lang = localStorage.getItem('chainlyverify-lang') || 'id';
const t = () => I18N[lang];
const $ = (sel) => document.querySelector(sel);

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (t()[key]) el.textContent = t()[key];
  });
  $('#langId').classList.toggle('active', lang === 'id');
  $('#langEn').classList.toggle('active', lang === 'en');
  localStorage.setItem('chainlyverify-lang', lang);
}
$('#langId').addEventListener('click', () => { lang = 'id'; applyLang(); refreshAll(); });
$('#langEn').addEventListener('click', () => { lang = 'en'; applyLang(); refreshAll(); });

async function api(path, options) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function setMsg(el, text, kind) {
  el.textContent = text || '';
  el.className = `form-msg ${kind || ''}`;
}

/** Deterministic QR-style matrix from the verification code (visual only). */
function drawPattern(canvas, seedText) {
  const size = 25;
  const cell = 7;
  canvas.width = size * cell;
  canvas.height = size * cell;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // xmur3-style seed + mulberry32 PRNG
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i += 1) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const rand = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  ctx.fillStyle = '#0B1F4A';
  const inFinder = (x, y) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!inFinder(x, y) && rand() > 0.52) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const finder = (fx, fy) => {
    ctx.fillStyle = '#0B1F4A'; ctx.fillRect(fx * cell, fy * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = '#ffffff'; ctx.fillRect((fx + 1) * cell, (fy + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = '#0B1F4A'; ctx.fillRect((fx + 2) * cell, (fy + 2) * cell, 3 * cell, 3 * cell);
  };
  finder(0, 0); finder(size - 7, 0); finder(0, size - 7);
}

function documentDetails(doc) {
  const L = t();
  const verifyUrl = `${location.origin}/verify/${doc.verificationCode}`;
  return `
    <dl class="kv">
      <dt>${L.code}</dt><dd class="mono">${esc(doc.verificationCode)}</dd>
      <dt>${L.title}</dt><dd>${esc(doc.title)}</dd>
      <dt>${L.issuer}</dt><dd>${esc(doc.issuer)}</dd>
      ${doc.ownerName ? `<dt>${L.owner}</dt><dd>${esc(doc.ownerName)}</dd>` : ''}
      <dt>${L.category}</dt><dd>${esc(L.categories[doc.category] || doc.category)}</dd>
      <dt>${L.registeredAt}</dt><dd>${esc(doc.registeredAt)} UTC</dd>
      <dt>${L.status}</dt><dd><span class="badge ${doc.status}">${doc.status === 'revoked' ? L.revoked : L.active}</span></dd>
      <dt>${L.verifications}</dt><dd>${doc.verificationCount}</dd>
      <dt>${L.hash}</dt><dd class="mono">${esc(doc.documentHash)}</dd>
      <dt>${L.simTx}</dt><dd class="mono">${esc(doc.anchor.txHash)} <span class="badge sim">${L.simulation}</span></dd>
      <dt>${L.simBlock}</dt><dd>${doc.anchor.blockNumber} · ${esc(doc.anchor.network)}</dd>
    </dl>
    <label>${L.verifyLink}</label>
    <div class="copy-row">
      <input type="text" readonly value="${esc(verifyUrl)}" id="verifyUrlInput">
      <button type="button" class="btn btn-ghost copy-btn" data-copy="${esc(verifyUrl)}">${L.copy}</button>
    </div>`;
}

function bindCopyButtons(root) {
  root.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); } catch { /* clipboard may be unavailable */ }
      const original = btn.textContent;
      btn.textContent = t().copied;
      setTimeout(() => { btn.textContent = original; }, 1600);
    });
  });
}

function showResult(container, resultClass, heading, doc, extraHtml = '') {
  container.hidden = false;
  container.innerHTML = `
    <div class="result ${resultClass}">
      <div class="result-flex">
        <div style="flex:1 1 340px">
          <h3>${esc(heading)}</h3>
          ${doc ? documentDetails(doc) : ''}
          ${extraHtml}
        </div>
        ${doc ? `<div class="pattern-wrap">
          <canvas id="patternCanvas" width="175" height="175" aria-label="${esc(t().patternCaption)}"></canvas>
          <p class="pattern-caption">${esc(t().patternCaption)}</p>
          <p class="mono">${esc(doc.verificationCode)}</p>
        </div>` : ''}
      </div>
    </div>`;
  if (doc) drawPattern(container.querySelector('#patternCanvas'), doc.verificationCode + doc.documentHash);
  bindCopyButtons(container);
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---- Register ----
$('#registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#registerMsg');
  setMsg(msg, t().loading);
  try {
    const data = await api('/api/documents/register', { method: 'POST', body: new FormData(e.target) });
    setMsg(msg, '', '');
    const extra = `
      <div class="revoke-key-box">
        <strong>${esc(t().revokeKeyTitle)}</strong>
        <div class="copy-row">
          <input type="text" readonly value="${esc(data.revokeKey)}" class="mono">
          <button type="button" class="btn btn-ghost copy-btn" data-copy="${esc(data.revokeKey)}">${t().copy}</button>
        </div>
        <p class="muted">${esc(data.anchorNotice)}</p>
      </div>`;
    showResult($('#registerResult'), 'registered', `✓ ${t().registered}`, data.document, extra);
    e.target.reset();
    refreshAll();
  } catch (err) {
    setMsg(msg, err.message, 'error');
  }
});

// ---- Verify ----
async function doVerify(request) {
  const msg = $('#verifyMsg');
  setMsg(msg, t().loading);
  try {
    const data = await request();
    setMsg(msg, '', '');
    const heading = data.result === 'verified' ? `✓ ${t().verified}`
      : data.result === 'revoked' ? `✕ ${t().revoked}` : `? ${t().notFound}`;
    const extra = data.document ? '' : `<p>${esc(data.message || '')}</p>
      ${data.queriedHash ? `<p class="mono">${esc(t().hash)}: ${esc(data.queriedHash)}</p>` : ''}`;
    showResult($('#verifyResult'), data.result, heading, data.document, extra);
    refreshStats();
  } catch (err) {
    setMsg(msg, err.message, 'error');
  }
}
$('#verifyFileForm').addEventListener('submit', (e) => {
  e.preventDefault();
  doVerify(() => api('/api/verify', { method: 'POST', body: new FormData(e.target) }));
});
$('#verifyCodeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const query = $('#verifyQuery').value.trim();
  doVerify(() => api('/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  }));
});

// ---- Registry ----
async function loadRegistry() {
  const q = $('#registryQ').value.trim();
  const category = $('#registryCategory').value;
  const params = new URLSearchParams({ limit: '50' });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  const data = await api(`/api/documents?${params}`);
  const L = t();
  $('#registryList').innerHTML = data.documents.length ? data.documents.map((doc) => `
    <article class="doc-item">
      <div class="doc-item-head">
        <h3>${esc(doc.title)}</h3>
        <span class="badge ${doc.status}">${doc.status === 'revoked' ? L.revoked : L.active}</span>
        <span class="badge sim">${esc(L.categories[doc.category] || doc.category)}</span>
      </div>
      <div class="doc-meta">${esc(doc.issuer)}${doc.ownerName ? ` · ${esc(doc.ownerName)}` : ''} · ${esc(doc.registeredAt)} UTC · ${doc.verificationCount}× ${esc(L.verifications.toLowerCase())}</div>
      <div class="mono">${esc(doc.verificationCode)} · ${esc(doc.documentHash.slice(0, 24))}…</div>
      <div><button type="button" class="linklike verify-jump" data-code="${esc(doc.verificationCode)}">${L.verifyThis} →</button></div>
    </article>`).join('')
    : `<p class="muted">${esc(L.emptyRegistry)}</p>`;
  document.querySelectorAll('.verify-jump').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#verifyQuery').value = btn.dataset.code;
      $('#verify').scrollIntoView({ behavior: 'smooth' });
      $('#verifyCodeForm').requestSubmit();
    });
  });
}
$('#registryForm').addEventListener('submit', (e) => { e.preventDefault(); loadRegistry().catch(() => {}); });

// ---- Stats ----
async function refreshStats() {
  const s = await api('/api/stats');
  $('#statDocs').textContent = s.totalDocuments;
  $('#statVerifs').textContent = s.totalVerifications;
  $('#statActive').textContent = s.byStatus.active;
  $('#statRevoked').textContent = s.byStatus.revoked;
  const L = t();
  const max = Math.max(1, ...Object.values(s.byCategory));
  $('#categoryBars').innerHTML = Object.entries(s.byCategory).map(([cat, n]) => `
    <div class="bar-row">
      <span>${esc(L.categories[cat] || cat)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${(n / max) * 100}%"></div></div>
      <strong>${n}</strong>
    </div>`).join('');
  const resultLabel = { verified: L.verified, revoked: L.revoked, not_found: L.notFound };
  $('#recentActivity').innerHTML = s.recentActivity.map((a) => `
    <li><span class="dot ${a.result}"></span>
      <strong>${esc(resultLabel[a.result] || a.result)}</strong>
      <span class="muted">${esc(L.methods[a.method] || a.method)}${a.category ? ` · ${esc(L.categories[a.category] || a.category)}` : ''}</span>
      <span class="mono">${esc(a.hashPrefix || '')}…</span>
      <span class="muted">${esc(a.at)} UTC</span>
    </li>`).join('');
}

// ---- Revoke ----
$('#revokeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#revokeMsg');
  const form = new FormData(e.target);
  setMsg(msg, t().loading);
  try {
    await api(`/api/documents/${encodeURIComponent(form.get('code').trim().toUpperCase())}/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revokeKey: form.get('revokeKey'), reason: form.get('reason') }),
    });
    setMsg(msg, t().revokedOk, 'ok');
    e.target.reset();
    refreshAll();
  } catch (err) {
    setMsg(msg, err.message, 'error');
  }
});

function refreshAll() {
  refreshStats().catch(() => {});
  loadRegistry().catch(() => {});
}

applyLang();
refreshAll();

// Shareable verify link: /verify/CV-XXXX-XXXX auto-verifies the code.
const verifyMatch = location.pathname.match(/^\/verify\/(.+)$/);
if (verifyMatch) {
  const code = decodeURIComponent(verifyMatch[1]);
  $('#verifyQuery').value = code;
  $('#verify').scrollIntoView();
  $('#verifyCodeForm').requestSubmit();
}
