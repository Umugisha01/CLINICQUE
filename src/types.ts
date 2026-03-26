export type UserRole = 'admin' | 'staff' | 'patient';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: string;
}

export interface Doctor {
  id?: string;
  name: string;
  specialization: string;
  email: string;
  phone: string;
  availableHours: string;
}

export interface PatientProfile {
  uid: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  medicalHistory: string;
  createdAt: string;
}

export interface Appointment {
  id?: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  type: 'Consultation' | 'Follow-up' | 'Emergency' | 'Routine Checkup';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected';
  reason: string;
  rejectionReason?: string;
  aiTriage?: string;
  priority: 'low' | 'medium' | 'high' | 'emergency';
  createdAt: string;
}

export interface QueueEntry {
  id?: string;
  patientId: string;
  patientName: string;
  status: 'waiting' | 'in-consultation' | 'done';
  priority: 'low' | 'medium' | 'high' | 'emergency';
  joinedAt: string;
  estimatedWaitTime: number;
}
