import mongoose from 'mongoose';

const sequenceSchema = new mongoose.Schema({
  _id: { type: String },
  value: { type: Number, required: true, min: 0, default: 0 }
}, { versionKey: false });

export default mongoose.model('Sequence', sequenceSchema);
