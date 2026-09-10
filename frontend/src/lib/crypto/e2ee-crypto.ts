/**
 * WebCrypto E2EE implementation using X25519 (ECDH) and AES-GCM.
 */

export async function generateIdentityKeyPair(): Promise<CryptoKeyPair> {
  return (await window.crypto.subtle.generateKey(
    {
      name: 'X25519',
    },
    true, // extractable
    ['deriveKey', 'deriveBits']
  )) as CryptoKeyPair;
}

export async function exportKey(key: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey('raw', key);
  return btoa(String.fromCharCode(...new Uint8Array(exported)));
}

export async function importPublicKey(base64Key: string): Promise<CryptoKey> {
  const binaryDerString = atob(base64Key);
  const binaryDer = new Uint8Array(binaryDerString.length);
  for (let i = 0; i < binaryDerString.length; i++) {
    binaryDer[i] = binaryDerString.charCodeAt(i);
  }
  return await window.crypto.subtle.importKey(
    'raw',
    binaryDer,
    {
      name: 'X25519',
    },
    true,
    []
  );
}

export async function exportPrivateKey(key: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey('pkcs8', key);
  return btoa(String.fromCharCode(...new Uint8Array(exported)));
}

export async function importPrivateKey(base64Key: string): Promise<CryptoKey> {
  const binaryDerString = atob(base64Key);
  const binaryDer = new Uint8Array(binaryDerString.length);
  for (let i = 0; i < binaryDerString.length; i++) {
    binaryDer[i] = binaryDerString.charCodeAt(i);
  }
  return await window.crypto.subtle.importKey(
    'pkcs8',
    binaryDer,
    {
      name: 'X25519',
    },
    true,
    ['deriveKey', 'deriveBits']
  );
}

export async function deriveSharedSecret(
  privateKey: CryptoKey,
  publicKey: CryptoKey
): Promise<CryptoKey> {
  return await window.crypto.subtle.deriveKey(
    {
      name: 'X25519',
      public: publicKey,
    },
    privateKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function encryptMessage(
  sharedKey: CryptoKey,
  plaintext: string
): Promise<{ ciphertext: string; iv: string }> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  
  const encrypted = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    sharedKey,
    encoded
  );

  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    iv: btoa(String.fromCharCode(...iv)),
  };
}

export async function decryptMessage(
  sharedKey: CryptoKey,
  ciphertext: string,
  iv: string
): Promise<string> {
  let encryptedData: any;
  let ivData: any;

  try {
    encryptedData = new Uint8Array(
      atob(ciphertext).split('').map((c) => c.charCodeAt(0))
    );
    ivData = new Uint8Array(
      atob(iv).split('').map((c) => c.charCodeAt(0))
    );
  } catch (e) {
    return "[Decryption Failed]";
  }

  try {
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivData,
      },
      sharedKey,
      encryptedData
    );

    return new TextDecoder().decode(decrypted);
  } catch (e) {
    return "[Decryption Failed]";
  }
}

export async function deriveGroupKey(chatId: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(chatId),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  
  const salt = encoder.encode('eduprova-group-chat-salt-static');
  
  return await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 1000,
      hash: 'SHA-256'
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function deriveRecoveryKey(userId: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(userId),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  
  const salt = encoder.encode('eduprova-private-key-recovery-salt-static');
  
  return await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 1000,
      hash: 'SHA-256'
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPrivateKey(privateKey: CryptoKey, recoveryKey: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey('pkcs8', privateKey);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  
  const encrypted = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    recoveryKey,
    exported
  );

  const payload = {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    iv: btoa(String.fromCharCode(...iv))
  };

  return JSON.stringify(payload);
}

export async function decryptPrivateKey(wrappedJson: string, recoveryKey: CryptoKey): Promise<CryptoKey> {
  const { ciphertext, iv } = JSON.parse(wrappedJson);
  
  const encryptedData = new Uint8Array(
    atob(ciphertext).split('').map((c) => c.charCodeAt(0))
  );
  const ivData = new Uint8Array(
    atob(iv).split('').map((c) => c.charCodeAt(0))
  );

  const decrypted = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: ivData,
    },
    recoveryKey,
    encryptedData
  );

  return await window.crypto.subtle.importKey(
    'pkcs8',
    decrypted,
    {
      name: 'X25519',
    },
    true,
    ['deriveKey', 'deriveBits']
  );
}
