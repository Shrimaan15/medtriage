import { DoctorDashboardClient } from '@/components/doctor-dashboard-client';
import { DoctorLoginForm } from '@/components/doctor-login-form';
import { DoctorLogoutButton } from '@/components/doctor-logout-button';
import { getDoctorPatients, getDoctorProfileById } from '@/lib/doctor-data';
import { cookies } from 'next/headers';

export default async function DoctorPage({
  searchParams,
}: {
  searchParams: Promise<{ department?: string; doctorId?: string }>;
}) {
  await searchParams;
  const cookieStore = await cookies();
  const doctorId = cookieStore.get('doctor_session')?.value;

  if (!doctorId) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Doctor dashboard</p>
          <h1 className="text-3xl font-semibold text-slate-950">Sign in required</h1>
        </div>
        <DoctorLoginForm />
      </main>
    );
  }

  let patients: Awaited<ReturnType<typeof getDoctorPatients>> = [];
  let doctor: Awaited<ReturnType<typeof getDoctorProfileById>> | null = null;
  let error = '';

  try {
    doctor = await getDoctorProfileById(doctorId);
    patients = await getDoctorPatients(doctor.department, doctorId, doctor.name);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unable to load dashboard data.';
  }

  if (!doctor) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Doctor dashboard</p>
          <h1 className="text-3xl font-semibold text-slate-950">Sign in required</h1>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        </div>
        <DoctorLoginForm initialError={error || 'Your session is invalid. Please sign in again.'} />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Doctor dashboard</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold text-slate-950">{`${doctor.name} · ${doctor.department}`}</h1>
          <DoctorLogoutButton />
        </div>
        <p className="text-sm text-slate-600">Available slots: {doctor.availableSlots.join(', ')}</p>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      </div>
      <DoctorDashboardClient department={doctor.department} patients={patients} />
    </main>
  );
}
