export interface Medication {
  id: string;
  name: string;
  dosage: string;
  time: string; // HH:mm
  takenToday?: boolean;
}

export interface Patient {
  name: string;
  id: string;
}

const MEDS_KEY = 'mediremind_medications';
const USER_KEY = 'mediremind_user';

export const storage = {
  getMedications: (): Medication[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(MEDS_KEY);
    return data ? JSON.parse(data) : [];
  },
  saveMedication: (med: Medication) => {
    const meds = storage.getMedications();
    const index = meds.findIndex((m) => m.id === med.id);
    if (index >= 0) {
      meds[index] = med;
    } else {
      meds.push(med);
    }
    localStorage.setItem(MEDS_KEY, JSON.stringify(meds));
  },
  deleteMedication: (id: string) => {
    const meds = storage.getMedications().filter((m) => m.id !== id);
    localStorage.setItem(MEDS_KEY, JSON.stringify(meds));
  },
  getUser: (): Patient | null => {
    if (typeof window === 'undefined') return null;
    const data = localStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
  },
  setUser: (user: Patient) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clearUser: () => {
    localStorage.removeItem(USER_KEY);
  }
};