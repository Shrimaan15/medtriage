import { Schema, models, model } from 'mongoose';

const DoctorSchema = new Schema(
  {
    name: { type: String, required: true },
    department: { type: String, required: true },
    loginId: { type: String, required: true },
    accessCode: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, default: 4.5 },
    availableSlots: [{ type: String }],
  },
  { timestamps: true },
);

DoctorSchema.index({ department: 1, rating: -1, createdAt: 1 });
DoctorSchema.index({ loginId: 1 }, { unique: true });

export default models.Doctor || model('Doctor', DoctorSchema);
