import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Patient from '@/lib/models/Patient';
import type { PatientStatus } from '@/lib/types';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json()) as { status?: PatientStatus };
  const allowed: PatientStatus[] = ['Awaiting Triage', 'Testing Required', 'Ready', 'Completed', 'Treated'];
  const status = body.status && allowed.includes(body.status) ? body.status : 'Testing Required';

  const db = await connectToDatabase();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'MongoDB connection required.' }, { status: 503 });
  }

  await Patient.findByIdAndUpdate(id, { 'currentSession.status': status });
  return NextResponse.json({ ok: true, id, status });
}
