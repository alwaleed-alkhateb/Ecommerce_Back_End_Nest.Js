import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({
    minlength: 3,
    max_length: 20,
    required: true,
  })
  name!: string;

  @Prop({
    unique: true,
    required: true,
  })
  email!: string;

  @Prop({
    minlength: 8,
    max_length: 20,
    required: true,
  })
  password!: string;

  @Prop({ enum: ['user', 'admin'], default: 'user' })
  Role!: string;

  @Prop()
  avatar!: string;

  @Prop()
  age!: number;

  @Prop()
  phone!: string;

  @Prop()
  address!: string;

  @Prop({
    type: String,
    enum: ['active', 'inactive'],
    default: 'inactive',
  })
  active!: string;

  // Password reset: a bcrypt hash of the emailed code (never the code itself),
  // when it expires, and how many wrong guesses have been made.
  @Prop()
  verificationCode!: string;

  @Prop({ type: Date })
  verificationCodeExpires!: Date;

  @Prop({ type: Number, default: 0 })
  verificationAttempts!: number;

  // Account activation uses its own code so it can't be mixed up with a reset.
  @Prop()
  activationCode!: string;

  @Prop({ type: Date })
  activationCodeExpires!: Date;

  @Prop({ type: Number, default: 0 })
  activationAttempts!: number;

  @Prop({
    enum: ['male', 'female'],
  })
  gender!: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Never serialise secrets, whichever endpoint returns a user document.
const HIDDEN_FIELDS = [
  'password',
  'verificationCode',
  'verificationCodeExpires',
  'verificationAttempts',
  'activationCode',
  'activationCodeExpires',
  'activationAttempts',
  '__v',
];
UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    const out = ret as unknown as Record<string, unknown>;
    for (const field of HIDDEN_FIELDS) delete out[field];
    return out;
  },
});
