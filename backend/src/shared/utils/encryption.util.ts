import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHmac,
} from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard for GCM
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey(): string {
  const key = process.env.PII_ENCRYPTION_KEY;
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'CRITICAL SECURITY ERROR: PII_ENCRYPTION_KEY is not defined. Application cannot start in production without encryption keys.',
      );
    }
    // Return a dummy but consistent key for development if not provided
    return '0000000000000000000000000000000000000000000000000000000000000000';
  }
  return key;
}

/**
 * Encrypts a string using AES-256-GCM (Authenticated Encryption).
 */
export function encrypt(text: string): string {
  if (!text) return text;
  const iv = randomBytes(IV_LENGTH);
  const key = getEncryptionKey();

  const cipher = createCipheriv(ALGORITHM, Buffer.from(key, 'hex'), iv) as any;
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');

  // Format: iv:ciphertext:authTag
  return iv.toString('hex') + ':' + encrypted + ':' + authTag;
}

/**
 * Decrypts a string supporting both AES-256-GCM and legacy AES-256-CBC.
 */
export function decrypt(text: string): string {
  if (!text || !text.includes(':')) return text;

  const key = Buffer.from(getEncryptionKey(), 'hex');
  const parts = text.split(':');

  try {
    if (parts.length === 3) {
      // GCM Format: iv:ciphertext:authTag
      const iv = Buffer.from(parts[0], 'hex');
      const ciphertext = Buffer.from(parts[1], 'hex');
      const authTag = Buffer.from(parts[2], 'hex');

      const decipher = createDecipheriv(ALGORITHM, key, iv) as any;
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } else if (parts.length === 2) {
      // Legacy CBC Format: iv:ciphertext
      const iv = Buffer.from(parts[0], 'hex');
      const ciphertext = Buffer.from(parts[1], 'hex');

      const decipher = createDecipheriv('aes-256-cbc', key, iv);
      let decrypted = decipher.update(ciphertext as any, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }
  } catch (err) {
    // If decryption fails (e.g. wrong key or tampered data), return original or empty
    return text;
  }

  return text;
}

/**
 * Creates a deterministic hash for lookup.
 * This allows searching for an encrypted field without decrypting the whole DB.
 */
export function blindIndex(text: string): string {
  if (!text) return text;
  const key = getEncryptionKey();
  return createHmac('sha256', key)
    .update(text.toLowerCase().trim())
    .digest('hex');
}
