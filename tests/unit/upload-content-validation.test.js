'use strict';
const assert = require('assert');
const storage = require('../../src/lib/storage');

const png = Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0x00]);
assert.strictEqual(storage.hasValidSignature(png, 'image/png'), true);
assert.strictEqual(storage.hasValidSignature(png, 'image/jpeg'), false);
assert.strictEqual(storage.hasValidSignature(Buffer.from('%PDF-1.7'), 'application/pdf'), true);
assert.strictEqual(storage.hasValidSignature(Buffer.from('hello,world'), 'text/csv'), true);
assert.strictEqual(storage.hasValidSignature(Buffer.from([0x00,0x01]), 'text/csv'), false);
assert.throws(() => storage.validateFile({ buffer: png, mimeType: 'image/jpeg', size: png.length }), /content does not match/);
storage.deleteFile('../outside.txt').then(() => { throw new Error('expected traversal rejection'); }).catch(err => {
  assert.match(err.message, /Invalid storage key/);
  console.log('upload content validation: ok');
});
