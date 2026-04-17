import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Doctor from '@/lib/models/Doctor';
import Patient from '@/lib/models/Patient';

const SESSION_COOKIE = 'doctor_session';

function getCookieValue(cookieHeader: string | null, cookieName: string) {
  if (!cookieHeader) return '';

  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`));
  return match?.[1] ?? '';
}

export async function GET(request: Request) {
  try {
    const doctorId = getCookieValue(request.headers.get('cookie'), SESSION_COOKIE);

    if (!doctorId) {
      return NextResponse.json({ ok: false, error: 'Doctor session missing.' }, { status: 401 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ ok: false, error: 'MongoDB connection required.' }, { status: 503 });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return NextResponse.json({ ok: false, error: 'Doctor session is invalid.' }, { status: 401 });
    }

    const patients = await Patient.find({
      $or: [
        { 'currentSession.assignedDoctorId': doctor._id },
        { 'currentSession.assignedDoctorName': doctor.name },
      ],
    }).sort({ 'currentSession.triageScore': 1, createdAt: -1 });

    return NextResponse.json({
      ok: true,
      doctor: doctor.toObject(),
      patients: patients.map((patient) => patient.toObject()),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load doctor dashboard data.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
