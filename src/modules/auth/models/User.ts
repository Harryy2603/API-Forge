import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  tier: 'FREE' | 'PRO';
}

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  tier: { type: String, enum: ['FREE', 'PRO'], default: 'FREE' }
}, { timestamps: true });

export default mongoose.model<IUser>('User', UserSchema);