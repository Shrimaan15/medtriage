import { connectToDatabase } from '@/lib/mongoose';
import Doctor from '@/lib/models/Doctor';
import Patient from '@/lib/models/Patient';
import { demoPatientSeed } from '@/lib/patient-seed';

export const seedDoctors = [
  // Cardiology
  { name: 'Dr. Maya Shah', department: 'Cardiology', loginId: 'maya.shah', accessCode: 'DOC1001', rating: 4.9, availableSlots: ['09:00 AM', '11:00 AM', '02:30 PM'] },
  { name: 'Dr. Arjun Mehta', department: 'Cardiology', loginId: 'arjun.mehta', accessCode: 'DOC1002', rating: 4.7, availableSlots: ['10:00 AM', '01:30 PM', '04:00 PM'] },
  // Ophthalmology
  { name: 'Dr. Anya Kapoor', department: 'Ophthalmology', loginId: 'anya.kapoor', accessCode: 'DOC2001', rating: 4.8, availableSlots: ['09:30 AM', '12:00 PM', '03:00 PM'] },
  { name: 'Dr. Liam Chen', department: 'Ophthalmology', loginId: 'liam.chen', accessCode: 'DOC2002', rating: 4.6, availableSlots: ['10:30 AM', '01:00 PM', '04:30 PM'] },
  // Neurology
  { name: 'Dr. Neha Iyer', department: 'Neurology', loginId: 'neha.iyer', accessCode: 'DOC3001', rating: 4.9, availableSlots: ['08:30 AM', '11:30 AM', '02:00 PM'] },
  { name: 'Dr. Omar Rahman', department: 'Neurology', loginId: 'omar.rahman', accessCode: 'DOC3002', rating: 4.7, availableSlots: ['09:45 AM', '12:45 PM', '03:45 PM'] },
  // Internal Medicine
  { name: 'Dr. Sofia Reed', department: 'Internal Medicine', loginId: 'sofia.reed', accessCode: 'DOC4001', rating: 4.8, availableSlots: ['08:00 AM', '10:30 AM', '01:00 PM'] },
  { name: 'Dr. Ethan Park', department: 'Internal Medicine', loginId: 'ethan.park', accessCode: 'DOC4002', rating: 4.6, availableSlots: ['09:15 AM', '12:15 PM', '03:15 PM'] },
];

export async function ensureSeedDoctors() {
  const db = await connectToDatabase();
  if (!db) return;

  await Doctor.bulkWrite(
    seedDoctors.map((doctor) => ({
      updateOne: {
        filter: { loginId: doctor.loginId },
        update: { $set: doctor },
        upsert: true,
      },
    })),
  );
}

export async function ensureSeedPatient() {
  const db = await connectToDatabase();
  if (!db) return;

  const existing = await Patient.findOne({ name: demoPatientSeed.name });
  if (existing) return;

  const cardiologyDoctor = await Doctor.findOne({ department: demoPatientSeed.currentSession.assignedDepartment }).sort({ rating: -1, name: 1 });

  await Patient.create({
    ...demoPatientSeed,
    currentSession: {
      ...demoPatientSeed.currentSession,
      assignedDoctorId: cardiologyDoctor?._id ?? null,
      assignedDoctorName: cardiologyDoctor?.name ?? '',
    },
  });
}
