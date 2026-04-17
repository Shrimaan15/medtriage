import { connectToDatabase } from '@/lib/mongoose';
import Doctor from '@/lib/models/Doctor';
import Patient from '@/lib/models/Patient';
import { ensureSeedDoctors } from '@/lib/seed';

export async function getDoctorPatients(department?: string, doctorId?: string, doctorName?: string) {
  await ensureSeedDoctors();
  const db = await connectToDatabase();

  if (!db) {
    throw new Error('MongoDB connection required to load doctor dashboard patients.');
  }

  const filter: Record<string, unknown> = {};

  if (department) {
    filter['currentSession.assignedDepartment'] = department;
  }

  if (doctorId || doctorName) {
    filter.$or = [
      ...(doctorId ? [{ 'currentSession.assignedDoctorId': doctorId }] : []),
      ...(doctorName ? [{ 'currentSession.assignedDoctorName': doctorName }] : []),
    ];
  }

  const patients = await Patient.find(filter).sort({ 'currentSession.triageScore': 1 });
  return patients.map((patient) => patient.toObject());
}

export async function getDoctorProfile(department?: string) {
  await ensureSeedDoctors();
  const db = await connectToDatabase();

  if (!db) {
    throw new Error('MongoDB connection required to load doctor profile.');
  }

  const doctor = await Doctor.findOne(department ? { department } : {}).sort({ rating: -1, name: 1 });
  if (!doctor) {
    throw new Error(`No doctor found in MongoDB${department ? ` for department: ${department}` : ''}`);
  }

  return doctor.toObject();
}

export async function getDoctorProfileById(doctorId: string) {
  await ensureSeedDoctors();
  const db = await connectToDatabase();

  if (!db) {
    throw new Error('MongoDB connection required to load doctor profile.');
  }

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    throw new Error('Doctor login session is invalid.');
  }

  return doctor.toObject();
}

export async function listDoctorLoginOptions() {
  await ensureSeedDoctors();
  const db = await connectToDatabase();

  if (!db) {
    throw new Error('MongoDB connection required to load doctor login options.');
  }

  const doctors = await Doctor.find({}).sort({ department: 1, name: 1 });
  return doctors.map((doctor) => ({
    _id: doctor._id.toString(),
    name: doctor.name,
    department: doctor.department,
    loginId: doctor.loginId,
    demoAccessCode: doctor.accessCode,
  }));
}
