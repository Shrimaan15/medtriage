"use client";

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function DoctorLogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch('/api/doctors/logout', { method: 'POST' });
    router.refresh();
  }

  return (
    <Button type="button" variant="outline" onClick={logout}>
      Logout
    </Button>
  );
}
