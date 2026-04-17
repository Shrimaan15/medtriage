"use client";

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, Stethoscope } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScorePill } from '@/components/score-pill';
import { SbarReport } from '@/components/sbar-report';
import type { PatientStatus } from '@/lib/types';

export type DoctorPatient = {
  _id: string;
  name: string;
  age: number;
  gender: string;
  medicalHistory: string[];
  allergies: string[];
  currentSession: {
    symptoms: string;
    triageScore: number;
    assignedDepartment: string;
    assignedDoctorName?: string;
    appointmentSlot?: string;
    status: PatientStatus;
    imageUrl: string;
  };
  uploadedFiles?: Array<{ type: 'image' | 'pdf'; name: string; content?: string }>;
  sbarReport: string;
};

export function DoctorDashboardClient({ department, patients }: { department: string; patients: DoctorPatient[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(patients);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?._id ?? '');
  const [loading, setLoading] = useState(false);
  const activePatients = useMemo(
    () => rows.filter((patient) => patient.currentSession.status !== 'Treated').sort((a, b) => a.currentSession.triageScore - b.currentSession.triageScore),
    [rows],
  );
  const previousPatients = useMemo(
    () => rows.filter((patient) => patient.currentSession.status === 'Treated').sort((a, b) => a.name.localeCompare(b.name)),
    [rows],
  );
  const selectedPatient = rows.find((row) => row._id === selectedPatientId) ?? activePatients[0] ?? null;

  async function refreshPatients() {
    setLoading(true);
    try {
      const response = await fetch('/api/doctors/me/patients', { cache: 'no-store' });
      const payload = (await response.json()) as { ok?: boolean; error?: string; patients?: DoctorPatient[] };
      const refreshedPatients = payload.patients ?? [];

      if (!response.ok || !payload.ok || !refreshedPatients.length) return;

      setRows(refreshedPatients);
      setSelectedPatientId((current) => {
        if (refreshedPatients.some((patient) => patient._id === current)) {
          return current;
        }

        return refreshedPatients[0]?._id ?? '';
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshPatients();
    const timer = window.setInterval(() => {
      void refreshPatients();
    }, 10000);

    return () => window.clearInterval(timer);
  }, []);

  async function updateStatus(id: string, status: PatientStatus) {
    const response = await fetch(`/api/patients/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) return;

    router.refresh();
    void refreshPatients();

    setRows((current) =>
      current.map((patient) =>
        patient._id === id ? { ...patient, currentSession: { ...patient.currentSession, status } } : patient,
      ),
    );
  }

  function previewImage(patient: DoctorPatient) {
    if (patient.currentSession.imageUrl) {
      return patient.currentSession.imageUrl;
    }

    return patient.uploadedFiles?.find((file) => file.type === 'image' && file.content)?.content ?? '';
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            {department} queue
          </CardTitle>
          <CardDescription>Live queue for the signed-in doctor, refreshed from MongoDB and sorted by highest acuity.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => void refreshPatients()} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh queue'}
            </Button>
          </div>
          {activePatients.length ? (
            activePatients.map((patient) => (
              <div
                key={patient._id}
                className={`cursor-pointer rounded-2xl border p-4 ${selectedPatient?._id === patient._id ? 'border-slate-900 bg-slate-50' : 'border-slate-200'}`}
                onClick={() => setSelectedPatientId(patient._id)}
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-slate-900">{patient.name}</h3>
                      <ScorePill score={patient.currentSession.triageScore} />
                      <Badge>{patient.currentSession.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {patient.age} years · {patient.gender} · {patient.currentSession.assignedDepartment}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => updateStatus(patient._id, 'Testing Required')}>
                      <ShieldAlert className="mr-2 h-4 w-4" />
                      Refer for Testing
                    </Button>
                    <Button onClick={() => updateStatus(patient._id, 'Treated')}>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Mark Treated
                    </Button>
                  </div>
                </div>
                <Separator className="my-4" />
                <p className="text-sm text-slate-700">Symptoms: {patient.currentSession.symptoms}</p>
                {patient.currentSession.assignedDoctorName ? (
                  <p className="mt-1 text-sm text-slate-600">
                    Assigned doctor: {patient.currentSession.assignedDoctorName}
                    {patient.currentSession.appointmentSlot ? ` · Appointment: ${patient.currentSession.appointmentSlot}` : ''}
                  </p>
                ) : null}
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500">No patients are currently assigned to this department.</p>
          )}

          <Separator className="my-3" />
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-700">Previous patients</h3>
            {previousPatients.length ? (
              previousPatients.map((patient) => (
                <div key={patient._id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-slate-900">{patient.name}</p>
                  <p className="text-slate-600">Status: {patient.currentSession.status}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No treated patients yet.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Selected patient handover</CardTitle>
            <CardDescription>SBAR and image preview for the selected patient.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedPatient ? (
              <>
                <p className="text-sm font-medium text-slate-700">{selectedPatient.name}</p>
                {previewImage(selectedPatient) ? (
                  <img
                    src={previewImage(selectedPatient)}
                    alt={`${selectedPatient.name} attachment`}
                    className="max-h-72 w-full rounded-xl border border-slate-200 object-contain"
                  />
                ) : (
                  <p className="text-sm text-slate-500">No image attachment.</p>
                )}
                <SbarReport report={selectedPatient.sbarReport} />
              </>
            ) : (
              <p className="text-sm text-slate-500">No SBAR report available.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
