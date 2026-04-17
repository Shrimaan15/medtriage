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

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

function toFrequencyMap(tokens: string[]) {
  return tokens.reduce<Record<string, number>>((acc, token) => {
    acc[token] = (acc[token] ?? 0) + 1;
    return acc;
  }, {});
}

function cosineSimilarity(a: Record<string, number>, b: Record<string, number>) {
  const allKeys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const key of allKeys) {
    const av = a[key] ?? 0;
    const bv = b[key] ?? 0;
    dot += av * bv;
    magA += av * av;
    magB += bv * bv;
  }

  if (!magA || !magB) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function protocolChunk(protocol: ProtocolRule) {
  return [
    protocol.department,
    protocol.esi_criteria,
    protocol.symptom_keywords.join(' '),
    protocol.recommended_tests.join(' '),
  ].join(' ');
}

export function retrieveProtocolContext(symptoms: string, topK = 2) {
  const protocols = loadProtocols().protocols;
  const queryVector = toFrequencyMap(tokenize(symptoms));

  const ranked = protocols
    .map((protocol) => {
      const chunkVector = toFrequencyMap(tokenize(protocolChunk(protocol)));
      const similarity = cosineSimilarity(queryVector, chunkVector);
      return { protocol, similarity };
    })
    .sort((a, b) => b.similarity - a.similarity);

  const topMatches = ranked.slice(0, Math.max(1, topK));
  const selected = topMatches[0]?.protocol ?? protocols[0];

  const context = topMatches
    .map(
      ({ protocol, similarity }, index) =>
        `Rank ${index + 1} (score ${similarity.toFixed(3)}): Department=${protocol.department}; Min ESI=${protocol.min_esi}; Criteria=${protocol.esi_criteria}; Tests=${protocol.recommended_tests.join(', ')}`,
    )
    .join('\n');

  return {
    selected,
    matches: topMatches.map(({ protocol }) => protocol),
    context,
  };
}
