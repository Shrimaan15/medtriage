import { NextResponse } from 'next/server';
import { ensureSeedDoctors } from '@/lib/seed';
import { listDoctorsByDepartment } from '@/lib/doctor-mapper';
import Doctor from '@/lib/models/Doctor';
import { connectToDatabase } from '@/lib/mongoose';

export async function GET(request: Request) {
  await ensureSeedDoctors();

  const { searchParams } = new URL(request.url);
  const department = searchParams.get('department');

  if (!department) {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ doctors: [] });
    }

    const doctors = await Doctor.find({}).sort({ department: 1, rating: -1, name: 1 });
    return NextResponse.json({ doctors: doctors.map((doctor) => doctor.toObject()) });
  }

  const doctors = await listDoctorsByDepartment(department);
  return NextResponse.json({ doctors });
}
