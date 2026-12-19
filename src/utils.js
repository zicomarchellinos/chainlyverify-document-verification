'use strict';

const crypto = require('node:crypto');

const CATEGORIES = ['Sertifikat', 'Ijazah', 'Kontrak', 'Lainnya'];

const ALLOWED_FILES = {
  '.pdf': ['application/pdf'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.gif': ['image/gif'],
  '.webp': ['image/webp'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.txt': ['text/plain'],
};

function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function sha256Text(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I ambiguity

function generateVerificationCode() {
  const bytes = crypto.randomBytes(8);
  const chars = [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return `CV-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

function generateRevokeKey() {
  return `cvr_${crypto.randomBytes(32).toString('base64url')}`;
}

/** Hash a revoke key for storage: "scrypt:<saltHex>:<hashHex>". Plaintext is never stored. */
function hashRevokeKey(key) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(key), salt, 64);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

function verifyRevokeKey(key, stored) {
  if (!key || !stored) return false;
  const parts = String(stored).split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const salt = Buffer.from(parts[1], 'hex');
    const expected = Buffer.from(parts[2], 'hex');
    const actual = crypto.scryptSync(String(key), salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/**
 * Simulated Ethereum Sepolia anchor. This does NOT touch any real network:
 * the tx hash is derived locally and the block number is a local counter
 * offset from a fictional base. Always label it as a simulation in UI/API.
 */
const SIMULATED_BLOCK_BASE = 7_200_000;
function simulatedAnchor({ verificationCode, documentHash, sequence }) {
  const txHash = `0x${sha256Text(`chainlyverify:sepolia-simulation:${verificationCode}:${documentHash}:${sequence}`)}`;
  return {
    network: 'Ethereum Sepolia (simulation)',
    simulated: true,
    txHash,
    blockNumber: SIMULATED_BLOCK_BASE + Number(sequence || 0),
  };
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function isValidHash(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value.trim());
}

function normalizeCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

module.exports = {
  CATEGORIES,
  ALLOWED_FILES,
  sha256Buffer,
  sha256Text,
  generateVerificationCode,
  generateRevokeKey,
  hashRevokeKey,
  verifyRevokeKey,
  simulatedAnchor,
  cleanText,
  isValidHash,
  normalizeCode,
};
