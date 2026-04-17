import { PatientIntakeForm } from '@/components/patient-intake-form';

export default function PatientPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Patient intake</p>
        <h1 className="text-3xl font-semibold text-slate-950">Submit symptoms for intelligent triage</h1>
      </div>
      <PatientIntakeForm />
    </main>
  );
}
