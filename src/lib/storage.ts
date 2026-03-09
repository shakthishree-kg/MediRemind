// This file is now deprecated in favor of Firebase Firestore.
// Keeping types for compatibility during migration if needed, but logic is moved to Firebase.

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  time: string; // HH:mm
  patientId: string;
  hospitalInchargeId: string;
}

export interface PatientRecord {
  id: string;
  name: string;
  hospitalInchargeId: string;
  pictureUrl?: string;
  dateRegistered: string;
}

export interface HospitalInchargeProfile {
  id: string;
  name: string;
  email: string;
}
