import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserKeyBundle } from './schemas/key-bundle.schema.js';
import { UserWrappedKey } from './schemas/user-wrapped-key.schema.js';

@Injectable()
export class E2eeService {
  constructor(
    @InjectModel(UserKeyBundle.name)
    private readonly keyBundleModel: Model<UserKeyBundle>,
    @InjectModel(UserWrappedKey.name)
    private readonly wrappedKeyModel: Model<UserWrappedKey>,
  ) {}

  async storeWrappedKey(userId: string, wrappedKey: string) {
    const objectId = new Types.ObjectId(userId);
    const existing = await this.wrappedKeyModel.findOne({ userId: objectId });

    if (existing) {
      existing.wrappedKey = wrappedKey;
      return existing.save();
    }

    return this.wrappedKeyModel.create({
      userId: objectId,
      wrappedKey,
    });
  }

  async getWrappedKey(userId: string) {
    if (!Types.ObjectId.isValid(userId)) return null;
    const objectId = new Types.ObjectId(userId);
    const keyRecord = await this.wrappedKeyModel.findOne({ userId: objectId });
    return keyRecord ? keyRecord.wrappedKey : null;
  }

  async registerKeyBundle(userId: string, bundleData: any) {
    // Use ObjectId so the query matches the stored field type correctly.
    // Without this, findOne never matches and every call tries to create a
    // new document, hitting a duplicate-key error on repeated registrations.
    const objectId = new Types.ObjectId(userId);
    const existing = await this.keyBundleModel.findOne({ userId: objectId });

    if (existing) {
      Object.assign(existing, bundleData);
      return existing.save();
    }

    return this.keyBundleModel.create({
      userId: new Types.ObjectId(userId),
      ...bundleData,
    });
  }

  async getKeyBundle(userId: string) {
    if (!Types.ObjectId.isValid(userId)) return null;
    const objectId = new Types.ObjectId(userId);

    const bundle = await this.keyBundleModel.findOne({ userId: objectId });
    if (!bundle) return null;

    // Atomically pop the first one-time prekey (if any) to avoid a
    // mutate+save race condition that could throw an unhandled 500.
    let oneTimeKey: { keyId: number; publicKey: string } | null = null;
    if (bundle.oneTimePreKeys.length > 0) {
      const updated = await this.keyBundleModel.findOneAndUpdate(
        { userId: objectId, 'oneTimePreKeys.0': { $exists: true } },
        { $pop: { oneTimePreKeys: -1 } }, // -1 removes the first element
        { new: false }, // return the document BEFORE the update to read the popped key
      );
      if (updated && updated.oneTimePreKeys.length > 0) {
        oneTimeKey = updated.oneTimePreKeys[0];
      }
    }

    return {
      userId: bundle.userId,
      registrationId: bundle.registrationId,
      identityPublicKey: bundle.identityPublicKey,
      signedPreKey: bundle.signedPreKey,
      oneTimePreKey: oneTimeKey,
    };
  }

  async addOneTimePreKeys(
    userId: string,
    keys: { keyId: number; publicKey: string }[],
  ) {
    return this.keyBundleModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $push: { oneTimePreKeys: { $each: keys } } },
      { new: true },
    );
  }
}
