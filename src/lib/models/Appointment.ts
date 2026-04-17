import { Schema, models, model } from 'mongoose';

const AppointmentSchema = new Schema(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    department: { type: String, required: true },
    slot: { type: String, required: true },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  { timestamps: true },
);

AppointmentSchema.index({ doctorId: 1, slot: 1 }, { unique: true });
AppointmentSchema.index({ patientId: 1, createdAt: -1 });

export default models.Appointment || model('Appointment', AppointmentSchema);
