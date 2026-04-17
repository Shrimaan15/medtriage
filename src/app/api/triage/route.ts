import { NextResponse } from 'next/server';
import { runTriageWorkflow } from '@/lib/langgraph/triage-graph';
import { ensureSeedDoctors } from '@/lib/seed';
import type { PatientIntake, UploadedPatientFile } from '@/lib/types';

async function extractPdfText(file: UploadedPatientFile): Promise<UploadedPatientFile> {
  if (file.type !== 'pdf' || !file.content) {
    return file;
  }

  try {
    const [, base64] = file.content.split('base64,');
    if (!base64) {
      return file;
    }

    const buffer = Buffer.from(base64, 'base64');
    const pdfParseModule = await import('pdf-parse');
    const parsePdf = (pdfParseModule.default ?? pdfParseModule) as (dataBuffer: Buffer) => Promise<{ text?: string }>;
    const parsed = await parsePdf(buffer);

    return {
      ...file,
      content: parsed.text?.replace(/\s+/g, ' ').trim().slice(0, 8000) ?? '',
    };
  } catch {
    return {
      ...file,
      content: '',
    };
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PatientIntake;

    if (!body?.symptoms?.trim()) {
      return NextResponse.json({ ok: false, error: 'Symptoms are required for RAG triage.' }, { status: 400 });
    }

    const uploadedFiles = await Promise.all((body.uploadedFiles ?? []).map((file) => extractPdfText(file)));

    await ensureSeedDoctors();
    const result = await runTriageWorkflow({ ...body, uploadedFiles });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Triage pipeline failed.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
