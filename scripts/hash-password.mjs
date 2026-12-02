// Usage: node scripts/hash-password.mjs '<password>'
// Prints the PBKDF2 hash to store as the ADMIN_PASS_HASH secret in Cloudflare (never store the plain password).
import { hashPassword } from '../functions/_lib/core.js';

const pw = process.argv[2];
if (!pw || pw.length < 10) { console.error('Give a password of at least 10 characters.'); process.exit(1); }
console.log(await hashPassword(pw));
