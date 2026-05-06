import mongoose, { Schema, Document } from 'mongoose';

export interface IProject extends Document {
  userId?: mongoose.Types.ObjectId; // Optional until we build the Auth phase
  name: string;
  apiKey: string; // Used to authenticate incoming mock requests
}

const ProjectSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  apiKey: { type: String, required: true, unique: true }
}, { timestamps: true });

export default mongoose.model<IProject>('Project', ProjectSchema);