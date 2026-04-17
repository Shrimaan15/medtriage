"use client";

import { useMemo, useState, type FormEvent, type ChangeEvent } from 'react';
import { Mic, Paperclip, Sparkles, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { ScorePill } from '@/components/score-pill';
import { SbarReport } from '@/components/sbar-report';
import type { DoctorSummary, PatientIntake, TriageResult } from '@/lib/types';
import { urgencyLabel } from '@/lib/urgency';

const speechRecognitionCtor = typeof window !== 'undefined' ? (window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ?? (window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any }).webkitSpeechRecognition : undefined;

function splitList(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function PatientIntakeForm() {
  const [form, setForm] = useState({
    name: '',
    age: '',
    gender: 'Female',
    medicalHistory: '',
    allergies: '',
    symptoms: '',
    imageUrl: '',
  });
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ type: 'image' | 'pdf'; name: string; content?: string }>>([]);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [doctors, setDoctors] = useState<DoctorSummary[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookingMessage, setBookingMessage] = useState('');
  const [error, setError] = useState('');

  const urgency = useMemo(() => (result ? urgencyLabel(result.triageScore) : ''), [result]);

  function updateField<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startVoiceCapture() {
    if (!speechRecognitionCtor) {
      setError('Voice input is not supported in this browser.');
      return;
    }

    const recognition = new speechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setError('');
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      updateField('symptoms', transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setError('Unable to capture voice input.');
    };

    recognition.onend = () => setIsListening(false);
    recognition.start();
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.currentTarget.files;
    if (!files) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();

      reader.onload = async (event) => {
        const content = event.target?.result as string;
        let fileType: 'image' | 'pdf' = 'image';
        let fileContent = '';

        if (file.type === 'application/pdf') {
          fileType = 'pdf';
          // For PDFs, extract text content (simplified - just store base64)
          fileContent = content;
        } else if (file.type.startsWith('image/')) {
          fileType = 'image';
          // For images, store the data URL for display
          fileContent = content;
        }

        setUploadedFiles((prev) => [...prev, { type: fileType, name: file.name, content: fileContent }]);
      };

      if (file.type === 'application/pdf') {
        reader.readAsDataURL(file);
      } else if (file.type.startsWith('image/')) {
        reader.readAsDataURL(file);
      }
    }

    // Reset input
    e.currentTarget.value = '';
  }

  function removeFile(index: number) {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    const payload: PatientIntake & { uploadedFiles: Array<{ type: 'image' | 'pdf'; name: string; content?: string }> } = {
      name: form.name,
      age: Number(form.age),
      gender: form.gender as PatientIntake['gender'],
      medicalHistory: splitList(form.medicalHistory),
      allergies: splitList(form.allergies),
      symptoms: form.symptoms,
      imageUrl: form.imageUrl,
      uploadedFiles,
    };

    try {
      const response = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const failure = (await response.json()) as { error?: string };
        throw new Error(failure.error ?? 'Triage request failed');
      }

      const data = (await response.json()) as TriageResult;
      setResult(data);

      const doctorsResponse = await fetch(`/api/doctors?department=${encodeURIComponent(data.assignedDepartment)}`);
      if (doctorsResponse.ok) {
        const doctorsPayload = (await doctorsResponse.json()) as { doctors: DoctorSummary[] };
        setDoctors(doctorsPayload.doctors);
        const topDoctor = doctorsPayload.doctors[0];
        if (topDoctor) {
          setSelectedDoctorId(topDoctor._id);
          setSelectedSlot(topDoctor.availableSlots[0] ?? '');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit triage request right now.');
    } finally {
      setLoading(false);
    }
  }

  const selectedDoctor = doctors.find((doctor) => doctor._id === selectedDoctorId) ?? null;

  async function bookAppointment() {
    if (!result?.patientId || !selectedDoctorId || !selectedSlot) {
      setBookingMessage('Select a doctor and slot before booking.');
      return;
    }

    setBooking(true);
    setBookingMessage('');

    const response = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: result.patientId,
        doctorId: selectedDoctorId,
        slot: selectedSlot,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setBookingMessage(payload.error ?? 'Unable to schedule appointment.');
      setBooking(false);
      return;
    }

    const payload = (await response.json()) as { doctorName: string; slot: string };
    setBookingMessage(`Appointment scheduled with ${payload.doctorName} at ${payload.slot}.`);
    setBooking(false);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader>
          <CardTitle>Patient Intake</CardTitle>
          <CardDescription>Capture voice or text symptoms and trigger the RAG-enhanced triage workflow.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={form.name} onChange={(e: ChangeEvent<HTMLInputElement>) => updateField('name', e.target.value)} placeholder="Patient name" required />
              </div>
              <div>
                <Label htmlFor="age">Age</Label>
                <Input id="age" type="number" value={form.age} onChange={(e: ChangeEvent<HTMLInputElement>) => updateField('age', e.target.value)} placeholder="42" required />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="gender">Gender</Label>
                <select
                  id="gender"
                  value={form.gender}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => updateField('gender', e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <Label htmlFor="fileUpload">Medical documents (PDF/Image)</Label>
                <div>
                  <input
                    id="fileUpload"
                    type="file"
                    multiple
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('fileUpload')?.click()}
                    className="w-full"
                  >
                    <Paperclip className="mr-2 h-4 w-4" />
                    Upload Files
                  </Button>
                </div>
              </div>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-medium text-slate-600">Uploaded Files:</p>
                <div className="space-y-2">
                  {uploadedFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded bg-white p-2 text-xs text-slate-700">
                      <span>{file.type === 'pdf' ? '📄' : '🖼️'} {file.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="medicalHistory">Medical history</Label>
              <Input id="medicalHistory" value={form.medicalHistory} onChange={(e: ChangeEvent<HTMLInputElement>) => updateField('medicalHistory', e.target.value)} placeholder="Hypertension, diabetes" />
            </div>

            <div>
              <Label htmlFor="allergies">Allergies</Label>
              <Input id="allergies" value={form.allergies} onChange={(e: ChangeEvent<HTMLInputElement>) => updateField('allergies', e.target.value)} placeholder="Penicillin, latex" />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="symptoms">Chief complaint</Label>
                <Button type="button" variant="ghost" size="sm" onClick={startVoiceCapture}>
                  <Mic className="mr-2 h-4 w-4" />
                  {isListening ? 'Listening…' : 'Voice'}
                </Button>
              </div>
              <Textarea
                id="symptoms"
                value={form.symptoms}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => updateField('symptoms', e.target.value)}
                placeholder="Describe symptoms in detail"
                required
              />
            </div>

            {error ? <p className="text-sm text-rose-600">{error}</p> : null}

            <Button type="submit" className="w-full" disabled={loading}>
              <Sparkles className="mr-2 h-4 w-4" />
              {loading ? 'Analyzing triage' : 'Submit for triage'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="bg-gradient-to-br from-slate-950 to-slate-800 text-white">
          <CardHeader>
            <CardTitle className="text-white">Clinical feedback</CardTitle>
            <CardDescription className="text-slate-300">Assigned department and urgency are displayed after triage.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {result ? (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge className="bg-white/10 text-white">Department: {result.assignedDepartment}</Badge>
                  <Badge className="bg-white/10 text-white">Urgency: {urgency}</Badge>
                  <ScorePill score={result.triageScore} />
                </div>
                <Separator className="bg-white/10" />
                <p className="text-sm text-slate-200">RAG context: {result.retrievedContext}</p>
                <p className="text-sm text-slate-200">Assessment: {result.rationale}</p>
                {result.assignedDoctor ? (
                  <p className="text-sm text-slate-200">
                    Auto-mapped doctor: {result.assignedDoctor.name} (⭐ {result.assignedDoctor.rating.toFixed(1)})
                  </p>
                ) : null}
                <div className="rounded-2xl bg-white/5 p-4 text-sm text-slate-100">
                  Suggested tests: {result.recommendedTests.join(', ')}
                </div>

                <div className="space-y-2 rounded-2xl border border-white/20 p-4">
                  <p className="text-sm font-medium text-white">Schedule appointment</p>
                  <select
                    value={selectedDoctorId}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                      const doctorId = e.target.value;
                      setSelectedDoctorId(doctorId);
                      const doctor = doctors.find((item) => item._id === doctorId);
                      setSelectedSlot(doctor?.availableSlots[0] ?? '');
                    }}
                    className="h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-sm text-white"
                  >
                    {doctors.map((doctor) => (
                      <option key={doctor._id} value={doctor._id} className="text-slate-900">
                        {doctor.name} · ⭐ {doctor.rating.toFixed(1)}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedSlot}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setSelectedSlot(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-sm text-white"
                    disabled={!selectedDoctor}
                  >
                    {(selectedDoctor?.availableSlots ?? []).map((slot) => (
                      <option key={slot} value={slot} className="text-slate-900">
                        {slot}
                      </option>
                    ))}
                  </select>

                  <Button type="button" onClick={bookAppointment} disabled={booking || !selectedDoctor || !selectedSlot}>
                    {booking ? 'Scheduling...' : 'Schedule with selected doctor'}
                  </Button>
                  {bookingMessage ? <p className="text-xs text-slate-200">{bookingMessage}</p> : null}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-300">Submit symptoms to generate an assigned department and urgency status.</p>
            )}
          </CardContent>
        </Card>

        {result ? <SbarReport report={result.sbarReport} /> : null}
      </div>
    </div>
  );
}
