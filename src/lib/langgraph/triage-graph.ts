import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import Groq from 'groq-sdk';
import { connectToDatabase } from '@/lib/mongoose';
import Patient from '@/lib/models/Patient';
import { retrieveProtocolContext } from '@/lib/protocols-data';
import { pickBestDoctorByDepartment } from '@/lib/doctor-mapper';
import { ensureSeedDoctors } from '@/lib/seed';
import type { PatientIntake, TriageResult, UploadedPatientFile } from '@/lib/types';

function getGroqClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('Missing GROQ_API_KEY. API-backed RAG triage is required.');
  }

  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

const LangAnnotation: any = Annotation;
const stateSchema = LangAnnotation.Root({
  name: LangAnnotation({ default: () => '' }),
  age: LangAnnotation({ default: () => 0 }),
  gender: LangAnnotation({ default: () => 'Other' }),
  medicalHistory: LangAnnotation({ default: () => [] as string[] }),
  allergies: LangAnnotation({ default: () => [] as string[] }),
  symptoms: LangAnnotation({ default: () => '' }),
  uploadedFiles: LangAnnotation({ default: () => [] as Array<{ type: 'image' | 'pdf'; name: string; content?: string }> }),
  imageUrl: LangAnnotation({ default: () => '' }),
  retrievedContext: LangAnnotation({ default: () => '' }),
  assignedDepartment: LangAnnotation({ default: () => 'General' }),
  minEsi: LangAnnotation({ default: () => 4 }),
  triageScore: LangAnnotation({ default: () => 5 as 1 | 2 | 3 | 4 | 5 }),
  status: LangAnnotation({ default: () => 'Awaiting Triage' as TriageResult['status'] }),
  sbarReport: LangAnnotation({ default: () => '' }),
  rationale: LangAnnotation({ default: () => '' }),
  recommendedTests: LangAnnotation({ default: () => [] as string[] }),
  assignedDoctor: LangAnnotation({ default: () => null }),
  patientId: LangAnnotation({ default: () => '' }),
});

export type TriageState = Record<string, any>;

function extractJsonObject(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match?.[0]) {
    throw new Error('No JSON object found in model output.');
  }

  return match[0];
}

async function retrieval_node(state: TriageState) {
  const pdfContext = ((state.uploadedFiles as UploadedPatientFile[] | undefined) ?? [])
    .filter((file) => file.type === 'pdf' && file.content)
    .map((file) => `[PDF ${file.name}] ${file.content}`)
    .join('\n');

  const retrievalSymptoms = pdfContext ? `${state.symptoms}\n\nSupplemental PDF context:\n${pdfContext}` : state.symptoms;
  const { selected, context, matches } = retrieveProtocolContext(retrievalSymptoms, 4);
  const groq = getGroqClient();

  const retrievalResponse = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0.05,
    messages: [
      {
        role: 'system',
        content:
          'You are a retrieval-ranking assistant for emergency triage. Use user symptoms and supplemental document context to select the best matching department from provided protocol snippets. Return JSON only with keys selectedDepartment, retrievalReasoning, minEsi, recommendedTests (array of strings), mergedContext.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          symptoms: retrievalSymptoms,
          candidateProtocols: matches,
          lexicalRetrievalContext: context,
        }),
      },
    ],
  });

  const retrievalContent = retrievalResponse.choices[0]?.message?.content ?? '{}';
  const retrievalParsed = JSON.parse(extractJsonObject(retrievalContent)) as {
    selectedDepartment?: string;
    retrievalReasoning?: string;
    minEsi?: number;
    recommendedTests?: string[];
    mergedContext?: string;
  };

  return {
    retrievedContext:
      retrievalParsed.mergedContext ??
      `${context}\nSelected by retrieval ranker for department ${retrievalParsed.selectedDepartment ?? selected.department}.`,
    assignedDepartment: retrievalParsed.selectedDepartment ?? selected.department,
    minEsi: retrievalParsed.minEsi ?? selected.min_esi,
    recommendedTests: retrievalParsed.recommendedTests?.length ? retrievalParsed.recommendedTests : selected.recommended_tests,
    rationale:
      retrievalParsed.retrievalReasoning ??
      `Retrieval selected ${retrievalParsed.selectedDepartment ?? selected.department} from protocol knowledge base.`,
  };
}

async function triage_node(state: TriageState) {
  const groq = getGroqClient();
  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0.1,
    messages: [
      {
        role: 'system',
        content:
          'You are a healthcare triage assistant. You MUST use the supplied retrieval context for decisioning. Return JSON only with keys triageScore (1-5), assignedDepartment, rationale, status.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          symptoms: state.symptoms,
          medicalHistory: state.medicalHistory,
          allergies: state.allergies,
          retrievedContext: state.retrievedContext,
          retrievalRationale: state.rationale,
          candidateDepartment: state.assignedDepartment,
          minimumEsi: state.minEsi,
        }),
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? '{}';
  const parsed = JSON.parse(extractJsonObject(content)) as {
    triageScore?: number;
    assignedDepartment?: string;
    rationale?: string;
    status?: TriageResult['status'];
  };

  const triageScore = Math.min(5, Math.max(1, Math.round(parsed.triageScore ?? 3))) as 1 | 2 | 3 | 4 | 5;
  const allowedStatuses: TriageResult['status'][] = ['Awaiting Triage', 'Testing Required', 'Ready', 'Completed', 'Treated'];
  const computedStatus: TriageResult['status'] =
    parsed.status && allowedStatuses.includes(parsed.status)
      ? parsed.status
      : triageScore <= 2
        ? 'Testing Required'
        : 'Ready';

  return {
    triageScore,
    assignedDepartment: parsed.assignedDepartment ?? state.assignedDepartment,
    rationale: parsed.rationale ?? state.rationale,
    status: computedStatus,
  };
}

async function sbar_generator_node(state: TriageState) {
  const groq = getGroqClient();
  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0.1,
    messages: [
      {
        role: 'system',
        content:
          'Generate a professional healthcare SBAR handover. You must use retrieval context and triage rationale. Output plain text with exactly 4 lines prefixed S:, B:, A:, R:.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          symptoms: state.symptoms,
          medicalHistory: state.medicalHistory,
          allergies: state.allergies,
          triageScore: state.triageScore,
          assignedDepartment: state.assignedDepartment,
          retrievalContext: state.retrievedContext,
          rationale: state.rationale,
          recommendedTests: state.recommendedTests,
        }),
      },
    ],
  });

  const sbar = (response.choices[0]?.message?.content ?? '').trim();
  if (!sbar) {
    throw new Error('SBAR generation failed.');
  }

  return { sbarReport: sbar };
}

async function persistence_node(state: TriageState) {
  await ensureSeedDoctors();
  const db = await connectToDatabase();
  if (!db) {
    throw new Error('MongoDB connection required to persist triage records.');
  }

  const mappedDoctor = await pickBestDoctorByDepartment(state.assignedDepartment);

  const patient = await Patient.create({
    name: state.name,
    age: state.age,
    gender: state.gender,
    medicalHistory: state.medicalHistory,
    allergies: state.allergies,
    currentSession: {
      symptoms: state.symptoms,
      triageScore: state.triageScore,
      assignedDepartment: state.assignedDepartment,
      assignedDoctorId: mappedDoctor?._id ?? null,
      assignedDoctorName: mappedDoctor?.name ?? '',
      status: state.status,
      imageUrl:
        state.imageUrl ||
        (((state.uploadedFiles as UploadedPatientFile[] | undefined) ?? []).find((file) => file.type === 'image')?.content ?? ''),
    },
    sbarReport: state.sbarReport,
    uploadedFiles: state.uploadedFiles ?? [],
  });

  return {
    patientId: patient._id.toString(),
    assignedDoctor: mappedDoctor,
  };
}

const graph: any = new StateGraph(stateSchema)
  .addNode('retrieval_node', retrieval_node)
  .addNode('triage_node', triage_node)
  .addNode('sbar_generator_node', sbar_generator_node)
  .addNode('persistence_node', persistence_node)
  .addEdge(START, 'retrieval_node')
  .addEdge('retrieval_node', 'triage_node')
  .addEdge('triage_node', 'sbar_generator_node')
  .addEdge('sbar_generator_node', 'persistence_node')
  .addEdge('persistence_node', END)
  .compile();

export async function runTriageWorkflow(input: PatientIntake) {
  const result = await graph.invoke({
    name: input.name,
    age: input.age,
    gender: input.gender,
    medicalHistory: input.medicalHistory,
    allergies: input.allergies,
    symptoms: input.symptoms,
    imageUrl: input.imageUrl ?? '',
    uploadedFiles: input.uploadedFiles ?? [],
  });

  return {
    triageScore: result.triageScore,
    assignedDepartment: result.assignedDepartment,
    assignedDoctor: result.assignedDoctor,
    patientId: result.patientId,
    status: result.status,
    sbarReport: result.sbarReport,
    retrievedContext: result.retrievedContext,
    rationale: result.rationale,
    recommendedTests: result.recommendedTests,
  } satisfies TriageResult;
}
