import mongoose, { Schema, Document } from 'mongoose';

export interface IAnalyticsLog extends Document {
  projectId: mongoose.Types.ObjectId;
  method: string;
  routePath: string;
  status: number;
  latency: number;
  ip: string;
  createdAt: Date;
}

const AnalyticsLogSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  method: { type: String, required: true },
  routePath: { type: String, required: true },
  status: { type: Number, required: true },
  latency: { type: Number, required: true },
  ip: { type: String, required: true },
}, { 
  timestamps: true 
});

export default mongoose.model<IAnalyticsLog>('AnalyticsLog', AnalyticsLogSchema);