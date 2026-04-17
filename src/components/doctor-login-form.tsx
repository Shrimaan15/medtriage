"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

type DoctorLoginOption = {
  _id: string;
  name: string;
  department: string;
  loginId: string;
  demoAccessCode: string;
};

export function DoctorLoginForm({ initialError = '' }: { initialError?: string }) {
  const router = useRouter();
  const [options, setOptions] = useState<DoctorLoginOption[]>([]);
  const [loginId, setLoginId] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  useEffect(() => {
    let isMounted = true;

    async function loadOptions() {
      const response = await fetch('/api/doctors/login');
      const data = (await response.json()) as { doctors?: DoctorLoginOption[]; error?: string };

      if (!isMounted) return;

      if (!response.ok || !data.doctors) {
        setError(data.error ?? 'Unable to load doctor login options.');
        return;
      }

      setOptions(data.doctors);
      if (!loginId && data.doctors[0]) {
        setLoginId(data.doctors[0].loginId);
      }
    }

    void loadOptions();

    return () => {
      isMounted = false;
    };
  }, [loginId]);

  const selectedDoctor = useMemo(() => options.find((option) => option.loginId === loginId) ?? null, [options, loginId]);

  async function submitLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    const response = await fetch('/api/doctors/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId, accessCode }),
    });

    const payload = (await response.json()) as { ok?: boolean; error?: string };
    if (!response.ok || !payload.ok) {
      setError(payload.error ?? 'Invalid doctor credentials.');
      setLoading(false);
      return;
    }

    router.refresh();
    setLoading(false);
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Doctor login</CardTitle>
        <CardDescription>Use your unique doctor login credentials to access only your assigned patients.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submitLogin}>
          <div className="space-y-2">
            <Label htmlFor="loginId">Doctor account</Label>
            <select
              id="loginId"
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              required
            >
              {options.map((option) => (
                <option key={option._id} value={option.loginId}>
                  {option.name} · {option.department} · {option.loginId}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="accessCode">Access code</Label>
            <Input
              id="accessCode"
              value={accessCode}
              onChange={(event) => setAccessCode(event.target.value)}
              placeholder="Enter your unique code"
              required
            />
          </div>

          {selectedDoctor ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <p>Selected: {selectedDoctor.name} ({selectedDoctor.department})</p>
              <p>Login ID: {selectedDoctor.loginId}</p>
              <p>Access code: {selectedDoctor.demoAccessCode}</p>
            </div>
          ) : null}

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign in to doctor dashboard'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
