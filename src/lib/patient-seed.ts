export const demoPatientSeed = {
  name: 'Demo Patient Atlas',
  age: 56,
  gender: 'Male',
  medicalHistory: ['Hypertension', 'Type 2 Diabetes'],
  allergies: ['Penicillin'],
  currentSession: {
    symptoms: 'Chest pain with diaphoresis and shortness of breath',
    triageScore: 2,
    assignedDepartment: 'Cardiology',
    status: 'Testing Required',
    imageUrl: 'ref://demo-cardiac-image',
  },
  sbarReport:
    'S: Patient presents with chest pain, diaphoresis, and shortness of breath.\nB: Hypertension and Type 2 Diabetes; allergic to penicillin.\nA: High-risk cardiac profile with ESI 2 triage indication.\nR: Immediate ECG, troponin, cardiac monitoring, and urgent Cardiology review.',
} as const;
