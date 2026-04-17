import { readFileSync } from 'fs';
import path from 'path';

type ProtocolRule = {
  symptom_keywords: string[];
  department: string;
  min_esi: number;
  esi_criteria: string;
  recommended_tests: string[];
};

type ProtocolsFile = {
  protocols: ProtocolRule[];
};

const defaultProtocols: ProtocolsFile = {
  protocols: [
    {
      symptom_keywords: ['chest', 'heart'],
      department: 'Cardiology',
      min_esi: 2,
      esi_criteria: 'High-risk chest pain, cardiac symptoms, or concern for ACS require ESI 2 and urgent Cardiology routing.',
      recommended_tests: ['Immediate ECG', 'Troponin', 'Vital signs', 'Cardiac monitoring'],
    },
  ],
};

export function loadProtocols(): ProtocolsFile {
  try {
    const filePath = path.join(process.cwd(), 'knowledge_base', 'protocols.json');
    const raw = readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as ProtocolsFile;
  } catch {
    return defaultProtocols;
  }
}

export function matchProtocol(symptoms: string) {
  const normalized = symptoms.toLowerCase();
  const protocols = loadProtocols().protocols;

  const matched = protocols.find((protocol) =>
    protocol.symptom_keywords.some((keyword) => normalized.includes(keyword.toLowerCase())),
  );

  return matched ?? protocols[0];
}

export function urgencyLabel(score: number) {
  if (score <= 1) return 'Critical';
  if (score === 2) return 'Urgent';
  if (score === 3) return 'High Priority';
  if (score === 4) return 'Moderate';
  return 'Low';
}
