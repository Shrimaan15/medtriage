import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { ensureSeedDoctors, ensureSeedPatient } from '@/lib/seed';
import Doctor from '@/lib/models/Doctor';
import Patient from '@/lib/models/Patient';
import Appointment from '@/lib/models/Appointment';

export async function POST() {
  const db = await connectToDatabase();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        error: 'MONGODB_URI is not configured. Add your MongoDB Atlas connection string.',
      },
      { status: 400 },
    );
  }

  await ensureSeedDoctors();
  await ensureSeedPatient();

  const [doctorCount, patientCount, appointmentCount] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
    Appointment.countDocuments(),
  ]);

  return NextResponse.json({
    ok: true,
    message: 'MongoDB initialized, doctors seeded, and one demo patient inserted.',
    counts: {
      doctors: doctorCount,
      patients: patientCount,
      appointments: appointmentCount,
    },
  });
}
