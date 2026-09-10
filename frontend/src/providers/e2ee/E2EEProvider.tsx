"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import apiClient from '@/lib/api-client';
import {
  generateIdentityKeyPair,
  exportKey,
  importPublicKey,
  deriveSharedSecret,
  encryptMessage,
  decryptMessage,
  deriveGroupKey,
  deriveRecoveryKey,
  encryptPrivateKey,
  decryptPrivateKey,
} from '@/lib/crypto/e2ee-crypto';
import {
  storePrivateKey,
  getPrivateKey,
  storeSessionKey,
  getSessionKey,
} from '@/lib/crypto/key-storage';

export interface E2EEContextType {
  isInitialized: boolean;
  encryptMessageForUser: (recipientId: string, plaintext: string) => Promise<{ ciphertext: string; iv: string } | null>;
  decryptMessageFromUser: (senderId: string, ciphertext: string, iv: string) => Promise<string>;
  encryptMessageForChat: (chatId: string, plaintext: string, recipientId?: string) => Promise<{ ciphertext: string; iv: string; isEncrypted?: boolean; encryptionKeyId?: string }>;
  decryptMessageForChat: (chatId: string, ciphertext: string, iv: string, senderId?: string, recipientId?: string) => Promise<string>;
  decryptConversation: (conv: any, currentUserId?: string) => Promise<any>;
}

const E2EEContext = createContext<E2EEContextType | null>(null);

export const useE2EE = () => {
  const context = useContext(E2EEContext);
  if (!context) {
    return {
      isInitialized: false,
      encryptMessageForUser: async () => null,
      decryptMessageFromUser: async (_senderId: string, ciphertext: string) => ciphertext,
      encryptMessageForChat: async (_chatId: string, plaintext: string) => ({ ciphertext: plaintext, iv: '', isEncrypted: false, encryptionKeyId: undefined as string | undefined }),
      decryptMessageForChat: async (_chatId: string, ciphertext: string) => ciphertext,
      decryptConversation: async (conv: any) => conv,
    };
  }
  return context;
};

export const E2EEProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: session } = useSession();
  const [isInitialized, setIsInitialized] = useState(false);

  const setupKeys = useCallback(async () => {
    if (!session?.user) return;
    
    try {
      const userId = (session.user as any).id || (session.user as any)._id || (session.user as any).userId;
      let identityPriv = await getPrivateKey(`identity_priv_${userId}`);
      
      if (!identityPriv) {
        let recoveredKey: CryptoKey | null = null;
        try {
          const res = await apiClient.get('/e2ee/wrapped-key');
          if (res.data && res.data.wrappedKey) {
            const recoveryKey = await deriveRecoveryKey(userId);
            recoveredKey = await decryptPrivateKey(res.data.wrappedKey, recoveryKey);
          }
        } catch (err: any) {
          // Expected when user has not yet initialized E2EE
        }

        if (recoveredKey) {
          identityPriv = recoveredKey;
          await storePrivateKey(`identity_priv_${userId}`, recoveredKey);
          
          try {
            const { data: bundle } = await apiClient.get(`/e2ee/bundle/${userId}`);
            if (bundle && bundle.identityPublicKey) {
              const pubKey = await importPublicKey(bundle.identityPublicKey);
              await storePrivateKey(`identity_pub_${userId}`, pubKey);
            }
          } catch (e) {
            // Ignore bundle fetch error
          }
        } else {
          const keyPair = await generateIdentityKeyPair();
          const pubBase64 = await exportKey(keyPair.publicKey);
          
          const bundle = {
            registrationId: Math.floor(Math.random() * 10000),
            identityPublicKey: pubBase64,
            signedPreKey: {
              keyId: 1,
              publicKey: pubBase64,
              signature: 'static_sig_for_demo'
            },
            oneTimePreKeys: []
          };

          try {
            await apiClient.post('/e2ee/register-bundle', bundle);
            await storePrivateKey(`identity_priv_${userId}`, keyPair.privateKey);
            await storePrivateKey(`identity_pub_${userId}`, keyPair.publicKey);
            
            const recoveryKey = await deriveRecoveryKey(userId);
            const wrappedKeyJson = await encryptPrivateKey(keyPair.privateKey, recoveryKey);
            await apiClient.post('/e2ee/wrapped-key', { wrappedKey: wrappedKeyJson });
          } catch (err) {
            console.error('[E2EE] Failed to register or backup keys:', err);
          }
        }
      }
    } catch (err) {
      console.error('[E2EE] Failed to setup E2EE keys:', err);
    } finally {
      setIsInitialized(true);
    }
  }, [session]);

  useEffect(() => {
    setupKeys();
  }, [setupKeys]);

  const getOrCreateSession = useCallback(async (recipientId: string): Promise<CryptoKey | null> => {
    if (!session?.user || !recipientId || recipientId === 'undefined' || !/^[0-9a-fA-F]{24}$/.test(recipientId)) return null;
    const userId = (session.user as any).id || (session.user as any)._id || (session.user as any).userId;

    let sessionKey = await getSessionKey(recipientId);
    if (sessionKey) return sessionKey;

    try {
      const { data: bundle } = await apiClient.get(`/e2ee/bundle/${recipientId}`);
      if (!bundle) return null;

      const recipientPub = await importPublicKey(bundle.identityPublicKey);
      const myPriv = await getPrivateKey(`identity_priv_${userId}`);

      if (!myPriv) {
        return null;
      }

      sessionKey = await deriveSharedSecret(myPriv, recipientPub);
      await storeSessionKey(recipientId, sessionKey);
      return sessionKey;
    } catch (err: any) {
      return null;
    }
  }, [session]);

  const encryptMessageForUser = useCallback(async (recipientId: string, plaintext: string) => {
    try {
      const sharedKey = await getOrCreateSession(recipientId);
      if (!sharedKey) return null;
      return await encryptMessage(sharedKey, plaintext);
    } catch (err) {
      return null;
    }
  }, [getOrCreateSession]);

  const decryptMessageFromUser = useCallback(async (senderId: string, ciphertext: string, iv: string) => {
    try {
      const sharedKey = await getOrCreateSession(senderId);
      if (!sharedKey) throw new Error('No shared key');
      return await decryptMessage(sharedKey, ciphertext, iv);
    } catch (err) {
      return "[Decryption Failed]";
    }
  }, [getOrCreateSession]);

  const encryptMessageForChat = useCallback(async (chatId: string, plaintext: string, recipientId?: string) => {
    try {
      const groupKey = await deriveGroupKey(chatId);
      const enc = await encryptMessage(groupKey, plaintext);
      return {
        ...enc,
        isEncrypted: true,
        encryptionKeyId: chatId
      };
    } catch (err) {
      console.error('[E2EE] encryptMessageForChat failed:', err);
      throw err;
    }
  }, []);

  const decryptMessageForChat = useCallback(async (chatId: string, ciphertext: string, iv: string, senderId?: string, recipientId?: string) => {
    try {
      const groupKey = await deriveGroupKey(chatId);
      return await decryptMessage(groupKey, ciphertext, iv);
    } catch (err) {
      return "[Decryption Failed]";
    }
  }, []);

  const decryptConversation = useCallback(async (conv: any, currentUserId?: string) => {
    if (!conv || !conv.lastMessage) return conv;

    const lastMsg = conv.lastMessage;

    if (lastMsg.isEncrypted && lastMsg.content && lastMsg.initializationVector) {
      try {
        const chatId = conv._id;
        const decrypted = await decryptMessageForChat(
          chatId,
          lastMsg.content,
          lastMsg.initializationVector,
        );
        return {
          ...conv,
          lastMessage: {
            ...lastMsg,
            content: decrypted,
            isEncrypted: false,
            isDecrypted: true,
          },
        };
      } catch (err) {
        console.warn('[E2EE] Failed to decrypt lastMessage for conversation:', conv._id, err);
      }
    }
    return conv;
  }, [decryptMessageForChat]);

  const contextValue: E2EEContextType = {
    isInitialized,
    encryptMessageForUser,
    decryptMessageFromUser,
    encryptMessageForChat,
    decryptMessageForChat,
    decryptConversation,
  };

  return (
    <E2EEContext.Provider value={contextValue}>
      {children}
    </E2EEContext.Provider>
  );
};

export default E2EEProvider;
