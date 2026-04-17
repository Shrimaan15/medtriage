import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Appointment from '@/lib/models/Appointment';
import Doctor from '@/lib/models/Doctor';
import Patient from '@/lib/models/Patient';

type AppointmentPayload = {
  patientId: string;
  doctorId: string;
  slot: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as AppointmentPayload;
  const db = await connectToDatabase();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 503 });
  }

  const doctor = await Doctor.findById(body.doctorId);
  if (!doctor) {
    return NextResponse.json({ ok: false, error: 'Doctor not found' }, { status: 404 });
  }

  if (!doctor.availableSlots.includes(body.slot)) {
    return NextResponse.json({ ok: false, error: 'Selected slot is not available' }, { status: 400 });
  }

  await Doctor.findByIdAndUpdate(body.doctorId, { $pull: { availableSlots: body.slot } });

  const appointment = await Appointment.create({
    patientId: body.patientId,
    doctorId: body.doctorId,
    department: doctor.department,
    slot: body.slot,
    status: 'Scheduled',
  });

  await Patient.findByIdAndUpdate(body.patientId, {
    'currentSession.assignedDoctorId': doctor._id,
    'currentSession.assignedDoctorName': doctor.name,
    'currentSession.appointmentSlot': body.slot,
    'currentSession.status': 'Ready',
  });

  return NextResponse.json({
    ok: true,
    appointmentId: appointment._id.toString(),
    doctorName: doctor.name,
    slot: body.slot,
  });
}
