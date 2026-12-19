# ChainlyVerify

Document authenticity registry: register a document's **SHA-256 hash** (never its
contents), get a verification code + shareable verify link, and let anyone verify
the exact same file later. Includes revocation, a public registry explorer, a
stats dashboard, and **simulated** Ethereum Sepolia anchoring.

> ⚠️ **Simulation notice:** Sepolia anchoring in this app is a local simulation.
> The tx hash and block number are generated on your server; no real blockchain
> transaction is sent. See [Going live with a real contract](#going-live-with-a-real-contract)
> to swap in the included Solidity contract. Sample documents are fictional.

## Features

- **Register** — upload PDF / image / DOC / DOCX / TXT (max 10 MB, type + size
  validated). The file is hashed **in memory** and discarded; only the hash and
  metadata (title, issuer, optional owner name, category
  `Sertifikat | Ijazah | Kontrak | Lainnya`) are stored in SQLite.
- **Verification code + link + QR-style pattern** — e.g. `CV-7K9P-3QX2`,
  shareable `/verify/<code>` link, and a deterministic QR-style canvas matrix
  derived from the code (visual fingerprint, not a scannable QR code).
- **Public verify** — upload the same file, or enter a code / SHA-256 hash →
  **Terverifikasi** (registered date, issuer, status) / **Tidak ditemukan** /
  **Dicabut**. Every attempt is counted in the verification log.
- **Revoke** — a secret revoke key is issued **once** at registration and stored
  only as a salted scrypt hash. Revoking keeps the record, marked revoked.
- **Registry explorer** — public list of hashes/metadata only, with search and
  category filter.
- **Stats dashboard** — total documents, total verifications, counts by
  category/status/result, and recent anonymized activity (hash prefixes only).
- **Simulated Sepolia anchor** — simulated tx hash + block number per
  registration, clearly labeled as a simulation in UI and API.
- **Bilingual UI** — ID | EN toggle (default Indonesian), iOS-style navy design,
  responsive, vanilla frontend (no build step).
- **Hardening** — parameterized SQL, input validation, in-memory rate limiting,
  security headers (CSP, nosniff, frame denial, referrer/permissions policy).

## Quick start

Requirements: Node.js ≥ 22.5 (uses the built-in `node:sqlite`).

```bash
npm install
npm start          # http://localhost:3000
```

On first run the registry is seeded with ~10 fictional sample documents and a
sample verification log (`SEED=false` disables this). Configuration via
environment variables — see `.env.example` (`PORT`, `DB_PATH`, `MAX_FILE_MB`, `SEED`).

```bash
npm run dev        # watch mode
npm run seed       # seed fictional samples if the registry is empty
npm test           # node:test suite (hash, register/verify, modified file, revoke, stats, seed, headers)
```

## REST API

Base URL: `http://localhost:3000`. Errors are JSON: `{ "error": "..." }`
(bilingual messages). Write/verify endpoints are rate-limited (100 req / 15 min
per IP; 300 for `/api` overall).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | `{ ok: true, service: "chainlyverify" }` |
| `POST` | `/api/documents/register` | Multipart: `file`, `title`, `issuer`, `ownerName?`, `category`. → `201 { document, revokeKey, … }` (revoke key shown once). `400` validation, `409` hash already registered, `413` file too large. |
| `POST` | `/api/verify` | Multipart `file`, **or** JSON `{ "query": "<code or sha256>" }` (also accepts `code` / `hash`). → `{ result: "verified" \| "not_found" \| "revoked", label: {id, en}, document \| null }`. |
| `GET` | `/api/documents?q=&category=&status=&limit=&offset=` | Registry explorer (hashes/metadata only). → `{ total, limit, offset, documents[] }` |
| `GET` | `/api/documents/:code` | One document by verification code (or full hash). `404` if absent. |
| `POST` | `/api/documents/:code/revoke` | JSON `{ "revokeKey": "...", "reason?": "..." }`. → updated document. `401` wrong key, `404` unknown code, `409` already revoked. |
| `GET` | `/api/stats` | `{ totalDocuments, totalVerifications, byCategory, byStatus, byResult, recentActivity[] }` (anonymized). |

`document` object: `verificationCode`, `documentHash`, `title`, `issuer`,
`ownerName`, `category`, `fileName`, `fileSize`, `mimeType`, `status`
(`active`/`revoked`), `registeredAt`, `revokedAt`, `revokeReason`,
`verificationCount`, `verifyPath`, and
`anchor: { network: "Ethereum Sepolia (simulation)", simulated: true, txHash, blockNumber }`.
The revoke-key hash is never exposed.

Example:

```bash
curl -F file=@sertifikat.pdf -F title="Sertifikat Pelatihan" \
     -F issuer="Lembaga Contoh" -F category=Sertifikat \
     http://localhost:3000/api/documents/register

curl -H 'Content-Type: application/json' \
     -d '{"query":"CV-XXXX-XXXX"}' http://localhost:3000/api/verify
```

## How it works

1. Upload → server computes SHA-256 in memory → file buffer is dropped.
   Contents are never written to disk or the database.
2. Hash + metadata are stored in SQLite (`data/chainlyverify.db`) with a
   verification code, a one-time revoke key (scrypt-hashed at rest), and a
   simulated Sepolia anchor (locally derived tx hash + block counter).
3. Verification re-hashes the presented file (or looks up code/hash) and
   compares. Any modification produces a different hash → *Tidak ditemukan*.

## Going live with a real contract

`contracts/DocumentRegistry.sol` is a minimal, ready-to-deploy registry
(register / revoke / verify by hash or code; only hashes go on-chain).

1. Deploy it to Ethereum Sepolia (Remix, Foundry, or Hardhat) with a funded
   testnet account; note the contract address.
2. Add a chain client to the backend (e.g. `viem` or `ethers`) with
   `SEPOLIA_RPC_URL`, `REGISTRY_CONTRACT_ADDRESS`, and a signer key in `.env`
   (never commit the key).
3. In `src/app.js`, replace the `simulatedAnchor(...)` call in the register
   route with `contract.register(documentHash, code, category)`, await the
   receipt, and store the real `txHash` / `blockNumber` with
   `anchor_network = 'Ethereum Sepolia'` and `simulated: false`.
4. Mirror revocation on-chain in the revoke route (`contract.revoke(hash)`)
   and, optionally, cross-check `contract.verify(hash)` in `/api/verify`.

## Project structure

```
chainlyverify/
├── server.js                  # entry point
├── src/
│   ├── app.js                 # Express app + REST API
│   ├── db.js                  # node:sqlite schema + fictional seed
│   ├── utils.js               # SHA-256, codes, scrypt revoke keys, simulated anchor
│   └── seed.js                # npm run seed
├── public/                    # vanilla frontend (index.html, style.css, app.js)
├── contracts/DocumentRegistry.sol
├── tests/chainlyverify.test.js
└── data/                      # SQLite DB lives here (gitignored)
```

## License

MIT — see [LICENSE](LICENSE).

---

# ChainlyVerify (Bahasa Indonesia)

Registry keaslian dokumen: daftarkan **hash SHA-256** dokumen (bukan isinya),
dapatkan kode verifikasi + tautan berbagi, dan siapa pun dapat memverifikasi
file yang sama persis di kemudian hari. Dilengkapi pencabutan (revoke),
registry publik, dashboard statistik, dan anchoring Ethereum Sepolia
**simulasi**.

> ⚠️ **Catatan simulasi:** anchoring Sepolia di aplikasi ini adalah simulasi
> lokal. Tx hash dan nomor blok dibuat di server Anda; tidak ada transaksi
> blockchain nyata yang dikirim. Lihat bagian kontrak asli di atas untuk
> menggantinya dengan kontrak Solidity yang disertakan. Dokumen contoh
> bersifat fiktif.

## Fitur

- **Daftarkan** — unggah PDF / gambar / DOC / DOCX / TXT (maks. 10 MB,
  tervalidasi tipe + ukuran). File di-hash **di memori** lalu dibuang; yang
  disimpan di SQLite hanya hash dan metadata (judul, penerbit, nama pemilik
  opsional, kategori `Sertifikat | Ijazah | Kontrak | Lainnya`).
- **Kode verifikasi + tautan + pola gaya-QR** — contoh `CV-7K9P-3QX2`, tautan
  berbagi `/verify/<kode>`, dan matriks canvas gaya-QR deterministik dari kode
  (sidik jari visual, bukan QR yang dapat dipindai).
- **Verifikasi publik** — unggah file yang sama, atau masukkan kode / hash
  SHA-256 → **Terverifikasi** (tanggal terdaftar, penerbit, status) /
  **Tidak ditemukan** / **Dicabut**. Setiap percobaan tercatat di log verifikasi.
- **Cabut** — kunci pencabutan rahasia diterbitkan **sekali** saat pendaftaran
  dan disimpan hanya sebagai hash scrypt bergaram. Dokumen yang dicabut tetap
  tercatat dengan status dicabut.
- **Registry publik** — daftar hash/metadata saja, dengan pencarian dan filter
  kategori.
- **Dashboard statistik** — total dokumen, total verifikasi, jumlah per
  kategori/status/hasil, dan aktivitas terakhir yang dianonimkan (hanya awalan hash).
- **Anchor Sepolia simulasi** — tx hash + nomor blok simulasi per pendaftaran,
  dilabeli jelas sebagai simulasi di UI dan API.
- **UI dwibahasa** — tombol ID | EN (default Indonesia), desain navy gaya iOS,
  responsif, frontend vanilla (tanpa build step).
- **Keamanan** — SQL berparameter, validasi input, rate limiting di memori,
  security headers (CSP, nosniff, anti-frame, referrer/permissions policy).

## Mulai cepat

Syarat: Node.js ≥ 22.5 (memakai `node:sqlite` bawaan).

```bash
npm install
npm start          # http://localhost:3000
```

Pada jalan pertama, registry diisi ~10 dokumen contoh fiktif dan log verifikasi
contoh (`SEED=false` untuk menonaktifkan). Konfigurasi lewat environment
variable — lihat `.env.example` (`PORT`, `DB_PATH`, `MAX_FILE_MB`, `SEED`).

```bash
npm run dev        # mode watch
npm run seed       # isi data contoh fiktif bila registry kosong
npm test           # test node:test (hash, daftar/verifikasi, file diubah, cabut, statistik, seed, headers)
```

## REST API

Base URL: `http://localhost:3000`. Error berbentuk JSON `{ "error": "..." }`
(pesan dwibahasa). Endpoint tulis/verifikasi dibatasi rate limit
(100 req / 15 menit per IP; 300 untuk `/api` secara keseluruhan).

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/health` | `{ ok: true, service: "chainlyverify" }` |
| `POST` | `/api/documents/register` | Multipart: `file`, `title`, `issuer`, `ownerName?`, `category`. → `201 { document, revokeKey, … }` (kunci cabut tampil sekali). `400` validasi, `409` hash sudah terdaftar, `413` file terlalu besar. |
| `POST` | `/api/verify` | Multipart `file`, **atau** JSON `{ "query": "<kode atau sha256>" }` (juga menerima `code` / `hash`). → `{ result: "verified" \| "not_found" \| "revoked", label: {id, en}, document \| null }`. |
| `GET` | `/api/documents?q=&category=&status=&limit=&offset=` | Registry publik (hash/metadata saja). → `{ total, limit, offset, documents[] }` |
| `GET` | `/api/documents/:code` | Satu dokumen berdasarkan kode verifikasi (atau hash penuh). `404` bila tidak ada. |
| `POST` | `/api/documents/:code/revoke` | JSON `{ "revokeKey": "...", "reason?": "..." }`. → dokumen terbaru. `401` kunci salah, `404` kode tidak dikenal, `409` sudah dicabut. |
| `GET` | `/api/stats` | `{ totalDocuments, totalVerifications, byCategory, byStatus, byResult, recentActivity[] }` (anonim). |

Objek `document`: `verificationCode`, `documentHash`, `title`, `issuer`,
`ownerName`, `category`, `fileName`, `fileSize`, `mimeType`, `status`
(`active`/`revoked`), `registeredAt`, `revokedAt`, `revokeReason`,
`verificationCount`, `verifyPath`, dan
`anchor: { network: "Ethereum Sepolia (simulation)", simulated: true, txHash, blockNumber }`.
Hash kunci pencabutan tidak pernah ditampilkan.

## Cara kerja

1. Unggah → server menghitung SHA-256 di memori → buffer file dibuang.
   Isi file tidak pernah ditulis ke disk atau database.
2. Hash + metadata disimpan di SQLite (`data/chainlyverify.db`) dengan kode
   verifikasi, kunci pencabutan sekali tampil (di-hash scrypt saat disimpan),
   dan anchor Sepolia simulasi (tx hash turunan lokal + penghitung blok).
3. Verifikasi meng-hash ulang file yang ditunjukkan (atau mencari kode/hash)
   lalu membandingkannya. Perubahan apa pun menghasilkan hash berbeda →
   *Tidak ditemukan*.

## Beralih ke kontrak asli

`contracts/DocumentRegistry.sol` adalah registry minimal yang siap deploy
(register / revoke / verify berdasarkan hash atau kode; hanya hash yang masuk
on-chain).

1. Deploy ke Ethereum Sepolia (Remix, Foundry, atau Hardhat) dengan akun
   testnet berdana; catat alamat kontraknya.
2. Tambahkan klien chain ke backend (mis. `viem` atau `ethers`) dengan
   `SEPOLIA_RPC_URL`, `REGISTRY_CONTRACT_ADDRESS`, dan kunci signer di `.env`
   (jangan pernah commit kuncinya).
3. Di `src/app.js`, ganti panggilan `simulatedAnchor(...)` pada route register
   dengan `contract.register(documentHash, code, category)`, tunggu receipt,
   lalu simpan `txHash` / `blockNumber` asli dengan
   `anchor_network = 'Ethereum Sepolia'` dan `simulated: false`.
4. Cerminkan pencabutan ke on-chain di route revoke (`contract.revoke(hash)`)
   dan, bila perlu, cek silang `contract.verify(hash)` di `/api/verify`.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
