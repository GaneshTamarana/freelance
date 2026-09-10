import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ timestamps: true })
export class UserKeyBundle extends Document {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({ required: true })
  registrationId: number;

  @Prop({ required: true })
  identityPublicKey: string; // Base64 X25519

  @Prop({
    type: {
      keyId: Number,
      publicKey: String,
      signature: String,
    },
    required: true,
  })
  signedPreKey: {
    keyId: number;
    publicKey: string;
    signature: string;
  };

  @Prop({
    type: [
      {
        keyId: Number,
        publicKey: String,
      },
    ],
    default: [],
  })
  oneTimePreKeys: {
    keyId: number;
    publicKey: string;
  }[];
}

export const UserKeyBundleSchema = SchemaFactory.createForClass(UserKeyBundle);
