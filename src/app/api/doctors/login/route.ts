import { NextResponse } from 'next/server';
import Doctor from '@/lib/models/Doctor';
import { connectToDatabase } from '@/lib/mongoose';
import { ensureSeedDoctors } from '@/lib/seed';
import { listDoctorLoginOptions } from '@/lib/doctor-data';

const SESSION_COOKIE = 'doctor_session';

export async function GET() {
  try {
    const options = await listDoctorLoginOptions();
    return NextResponse.json({ doctors: options });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load doctors.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureSeedDoctors();
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ ok: false, error: 'MongoDB connection required.' }, { status: 503 });
    }

    const body = (await request.json()) as { loginId?: string; accessCode?: string };
    if (!body.loginId || !body.accessCode) {
      return NextResponse.json({ ok: false, error: 'loginId and accessCode are required.' }, { status: 400 });
    }

    const doctor = await Doctor.findOne({ loginId: body.loginId, accessCode: body.accessCode });
    if (!doctor) {
      return NextResponse.json({ ok: false, error: 'Invalid doctor credentials.' }, { status: 401 });
    }

    const response = NextResponse.json({
      ok: true,
      doctor: {
        _id: doctor._id.toString(),
        name: doctor.name,
        department: doctor.department,
        loginId: doctor.loginId,
      },
    });

    response.cookies.set(SESSION_COOKIE, doctor._id.toString(), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Doctor login failed.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
