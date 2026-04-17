export type PatientStatus = 'Awaiting Triage' | 'Testing Required' | 'Ready' | 'Completed' | 'Treated';

export type UploadedPatientFile = {
  type: 'image' | 'pdf';
  name: string;
  content?: string;
};

export type DoctorSummary = {
  _id: string;
  name: string;
  department: string;
  rating: number;
  availableSlots: string[];
};

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export type TriageResult = {
  triageScore: 1 | 2 | 3 | 4 | 5;
  assignedDepartment: string;
  assignedDoctor?: DoctorSummary | null;
  patientId?: string;
  status: PatientStatus;
  sbarReport: string;
  retrievedContext: string;
  rationale: string;
  recommendedTests: string[];
};

export type PatientIntake = {
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  medicalHistory: string[];
  allergies: string[];
  symptoms: string;
  imageUrl?: string;
  uploadedFiles?: UploadedPatientFile[];
};

export type DoctorProfile = {
  _id?: string;
  name: string;
  department: string;
  rating?: number;
  availableSlots: string[];
};

export type AppointmentRecord = {
  _id: string;
  patientId: string;
  doctorId: string;
  department: string;
  slot: string;
  status: AppointmentStatus;
};
