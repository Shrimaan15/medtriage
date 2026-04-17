import Doctor from '@/lib/models/Doctor';
import { connectToDatabase } from '@/lib/mongoose';
import type { DoctorSummary } from '@/lib/types';

export async function pickBestDoctorByDepartment(department: string): Promise<DoctorSummary | null> {
  const db = await connectToDatabase();
  if (!db) return null;

  const doctor = await Doctor.findOne({ department }).sort({ rating: -1, createdAt: 1 });
  if (!doctor) return null;

  return {
    _id: doctor._id.toString(),
    name: doctor.name,
    department: doctor.department,
    rating: doctor.rating ?? 4.5,
    availableSlots: doctor.availableSlots ?? [],
  };
}

export async function listDoctorsByDepartment(department: string): Promise<DoctorSummary[]> {
  const db = await connectToDatabase();
  if (!db) return [];

  const doctors = await Doctor.find({ department }).sort({ rating: -1, name: 1 });
  return doctors.map((doctor) => ({
    _id: doctor._id.toString(),
    name: doctor.name,
    department: doctor.department,
    rating: doctor.rating ?? 4.5,
    availableSlots: doctor.availableSlots ?? [],
  }));
}
