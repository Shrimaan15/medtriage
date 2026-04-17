import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">MedTriage</p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl">
            RAG-enhanced agentic healthcare triage.
          </h1>
          <p className="max-w-2xl text-lg text-slate-600">
            A Next.js App Router workflow powered by MongoDB, LangGraph, Groq, and local protocol retrieval for rapid clinical routing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/patient">
              <Button>Open patient intake</Button>
            </Link>
            <Link href="/doctor">
              <Button variant="outline">Open doctor dashboard</Button>
            </Link>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>System highlights</CardTitle>
            <CardDescription>Intake, RAG retrieval, SBAR handover, and department routing.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>• Voice and text patient intake</p>
            <p>• Local protocols.json routing rules</p>
            <p>• Stateful triage workflow with persistence</p>
            <p>• SBAR output in a readable report format</p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
