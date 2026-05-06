import mongoose, { Schema, Document } from 'mongoose';

export interface IMockData extends Document {
  endpointId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  document: any; // The actual fake data (e.g., { title: "1984", author: "George Orwell" })
}

const MockDataSchema = new Schema({
  endpointId: { type: Schema.Types.ObjectId, ref: 'Endpoint', required: true },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  document: { type: Schema.Types.Mixed, required: true } 
}, { timestamps: true });

// Performance indexing: We will query this collection constantly to serve API responses
MockDataSchema.index({ endpointId: 1 });

export default mongoose.model<IMockData>('MockData', MockDataSchema);