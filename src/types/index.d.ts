export interface User {
  uid: string;
  email: string;
  role: 'admin' | 'teacher' | 'parent' | 'student';
  name: string;
  createdAt: Date;
  status?: string;
  displayName?: string;
  photoURL?: string;
  studentId?: string;
}

export interface Student {
  id: string;
  studentId?: string;
  name: string;
  email: string;
  grade: string;
  age: number;
  parentEmail: string;
  photoUrl?: string;
  qrValue?: string;
  hasQR: boolean;
  createdBy: string;
  createdAt: Date;
  userId?: string;
  status?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  markedBy: string;
  markedAt: Date;
}

export interface ExamResult {
  id: string;
  studentId: string;
  studentName: string;
  subject: string;
  grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  score: number;
  totalMarks: number;
  examDate: string;
  createdBy: string;
  createdAt: Date;
}