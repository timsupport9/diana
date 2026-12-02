'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ValidationError } = require('./errors');

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
  ['text/csv', '.csv'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx']
]);

const MAX_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 15 * 1024 * 1024);

function hasValidSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  if (mimeType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  if (mimeType === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (mimeType === 'application/pdf') return buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-';
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && [0x03,0x05,0x07].includes(buffer[2]);
  if (mimeType === 'text/csv') return !buffer.includes(0);
  return false;
}

class LocalStorageAdapter {
  constructor(baseDir = null) {
    this.baseDir = baseDir || path.resolve(process.cwd(), 'uploads');
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  validateFile({ buffer, mimeType, size }) {
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new ValidationError(`Unsupported file MIME type: ${mimeType}`);
    }
    if (!hasValidSignature(buffer, mimeType)) {
      throw new ValidationError('File content does not match the declared file type');
    }
    if (size > MAX_BYTES) {
      throw new ValidationError(`File exceeds maximum upload limit of ${Math.round(MAX_BYTES / (1024 * 1024))} MB`);
    }
  }

  async saveBuffer(buffer, { originalName = 'file', mimeType, folder = 'general' }) {
    this.validateFile({ buffer, mimeType, size: buffer.length });

    const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
    const targetDir = path.join(this.baseDir, safeFolder);
    fs.mkdirSync(targetDir, { recursive: true });

    const ext = ALLOWED_MIME_TYPES.get(mimeType) || path.extname(originalName) || '';
    const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const fullPath = path.join(targetDir, filename);

    await fs.promises.writeFile(fullPath, buffer);

    return {
      key: `${safeFolder}/${filename}`,
      url: `/uploads/${safeFolder}/${filename}`,
      originalName: path.basename(String(originalName)).slice(0, 180),
      mimeType,
      size: buffer.length
    };
  }

  async deleteFile(key) {
    const normalized = path.normalize(String(key));
    if (path.isAbsolute(normalized) || normalized.split(path.sep).some(part => part === '..')) {
      throw new ValidationError('Invalid storage key');
    }
    const fullPath = path.resolve(this.baseDir, normalized);
    const relative = path.relative(this.baseDir, fullPath);
    if (!relative || relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) {
      throw new ValidationError('Invalid storage key');
    }
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
      return true;
    }
    return false;
  }
}

const storage = new LocalStorageAdapter();
storage.LocalStorageAdapter = LocalStorageAdapter;
storage.hasValidSignature = hasValidSignature;
module.exports = storage;
