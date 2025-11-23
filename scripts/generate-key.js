/**
 * Generate a new SERVER_AES_KEY for encryption
 * Run: node scripts/generate-key.js
 */

const crypto = require('crypto');

const key = crypto.randomBytes(32).toString('hex');

console.log('\n=== SERVER_AES_KEY Generated ===\n');
console.log('Add this to your .env file:\n');
console.log(`SERVER_AES_KEY=${key}\n`);
console.log('⚠️  Keep this key secret and secure!');
console.log('⚠️  Rotate regularly in production\n');
