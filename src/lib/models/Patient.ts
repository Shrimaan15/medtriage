import { Schema, models, model } from 'mongoose';

const UploadedFileSchema = new Schema(
  {
    type: { type: String, enum: ['image', 'pdf'], required: true },
    name: { type: String, required: true },
    content: { type: String, default: '' },
  },
  { _id: false },
);

const CurrentSessionSchema = new Schema(
  {
    symptoms: { type: String, default: '' },
    triageScore: { type: Number, min: 1, max: 5, default: 5 },
    assignedDepartment: { type: String, default: 'General' },
    assignedDoctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', default: null },
    assignedDoctorName: { type: String, default: '' },
    appointmentSlot: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Awaiting Triage', 'Testing Required', 'Ready', 'Completed', 'Treated'],
      default: 'Awaiting Triage',
    },
    imageUrl: { type: String, default: '' },
  },
  { _id: false },
);

const PatientSchema = new Schema(
  {
    name: { type: String, required: true },
    age: { type: Number, required: true },
    gender: { type: String, required: true },
    medicalHistory: [{ type: String }],
    allergies: [{ type: String }],
    currentSession: { type: CurrentSessionSchema, default: () => ({}) },
    sbarReport: { type: String, default: '' },
    uploadedFiles: [{ type: UploadedFileSchema, default: () => [] }],
  },
  { timestamps: true },
);

PatientSchema.index({ 'currentSession.assignedDepartment': 1, 'currentSession.triageScore': 1, createdAt: -1 });
PatientSchema.index({ 'currentSession.assignedDoctorId': 1, 'currentSession.status': 1, createdAt: -1 });

export type PatientDocument = typeof PatientSchema;

export default models.Patient || model('Patient', PatientSchema);
