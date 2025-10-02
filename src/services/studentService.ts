import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, where, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Student } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { getStudentImageUrl, getFallbackAvatar, uploadToImageKit } from './imagekitService';

interface CreateStudentData {
  name: string;
  email: string;
  grade: string;
  age: number;
  parentEmail: string;
  photo?: File;
  createdBy: string;
  hasQR?: boolean;
  userId?: string;
}



export const createStudent = async (studentData: CreateStudentData): Promise<Student> => {
  // Generate unique student ID
  const studentId = `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  let photoUrl = '';
  
  // Handle photo upload to ImageKit
  if (studentData.photo) {
    try {
      const uploadResult = await uploadToImageKit(studentData.photo, studentId);
      photoUrl = uploadResult.url;
    } catch (error) {
      console.error('Error uploading photo to ImageKit:', error);
      // Use ImageKit URL with fallback
      photoUrl = getStudentImageUrl(studentId, 'medium');
    }
  } else {
    // Use fallback avatar
    photoUrl = getFallbackAvatar(studentData.name);
  }

  const student: Omit<Student, 'id'> = {
    studentId: studentId,
    name: studentData.name,
    email: studentData.email,
    grade: studentData.grade,
    age: studentData.age,
    parentEmail: studentData.parentEmail,
    photoUrl: photoUrl,
    qrValue: studentData.hasQR ? generateQRCodeValue() : '',
    hasQR: studentData.hasQR || false,
    createdBy: studentData.createdBy,
    createdAt: new Date(),
    userId: studentData.userId,
    status: 'active'
  };

  const docRef = await addDoc(collection(db, 'students'), student);
  
  return {
    id: docRef.id,
    ...student
  };
};

export const getStudents = async (): Promise<Student[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, 'students'));
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      
      // Handle different date formats for createdAt
      let createdAtDate: Date;
      if (data.createdAt) {
        if (typeof data.createdAt.toDate === 'function') {
          createdAtDate = data.createdAt.toDate();
        } else if (data.createdAt instanceof Date) {
          createdAtDate = data.createdAt;
        } else if (typeof data.createdAt === 'string') {
          createdAtDate = new Date(data.createdAt);
        } else {
          createdAtDate = new Date();
        }
      } else {
        createdAtDate = new Date();
      }
      
      // Use ImageKit URL if studentId exists, otherwise fallback
      const photoUrl = data.photoUrl || 
        (data.studentId ? getStudentImageUrl(data.studentId, 'medium') : null) || 
        getFallbackAvatar(data.name || 'Student');
      
      return {
        id: doc.id,
        studentId: data.studentId || doc.id,
        name: data.name,
        email: data.email,
        grade: data.grade,
        age: data.age,
        parentEmail: data.parentEmail,
        photoUrl: photoUrl,
        qrValue: data.qrValue,
        hasQR: data.hasQR || false,
        createdAt: createdAtDate,
        createdBy: data.createdBy,
        status: data.status || 'active'
      } as Student;
    }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error fetching students:', error);
    throw new Error('Failed to fetch students');
  }
};

export const getStudentsByCreator = async (creatorId: string): Promise<Student[]> => {
  try {
    const q = query(collection(db, 'students'), where('createdBy', '==', creatorId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      
      // Handle different date formats for createdAt
      let createdAtDate: Date;
      if (data.createdAt) {
        if (typeof data.createdAt.toDate === 'function') {
          createdAtDate = data.createdAt.toDate();
        } else if (data.createdAt instanceof Date) {
          createdAtDate = data.createdAt;
        } else if (typeof data.createdAt === 'string') {
          createdAtDate = new Date(data.createdAt);
        } else {
          createdAtDate = new Date();
        }
      } else {
        createdAtDate = new Date();
      }
      
      // Use ImageKit URL if studentId exists, otherwise fallback
      const photoUrl = data.photoUrl || 
        (data.studentId ? getStudentImageUrl(data.studentId, 'medium') : null) || 
        getFallbackAvatar(data.name || 'Student');

      return {
        id: doc.id,
        studentId: data.studentId || doc.id,
        name: data.name,
        email: data.email,
        grade: data.grade,
        age: data.age,
        parentEmail: data.parentEmail,
        photoUrl: photoUrl,
        qrValue: data.qrValue,
        hasQR: data.hasQR || false,
        createdAt: createdAtDate,
        createdBy: data.createdBy,
        status: data.status || 'active'
      } as Student;
    }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error fetching students by creator:', error);
    throw new Error('Failed to fetch students');
  }
};

export const updateStudent = async (studentId: string, updates: Partial<Student>): Promise<void> => {
  const studentRef = doc(db, 'students', studentId);
  await updateDoc(studentRef, updates);
};

export const deleteStudent = async (studentId: string): Promise<void> => {
  await deleteDoc(doc(db, 'students', studentId));
};

export const generateQRForStudent = async (studentId: string): Promise<string> => {
  // Generate a QR code that contains a URL to the student ID page
  // Use window.location.origin to ensure we get the correct base URL in any environment
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const qrValue = `${baseUrl}/student-id/${studentId}`;
  await updateStudent(studentId, { qrValue: qrValue, hasQR: true });
  return qrValue;
};

export const findStudentByQR = async (qrValue: string): Promise<Student | null> => {
  // Check if it's a URL format
  let studentId;
  if (qrValue.includes('/student-id/')) {
    // Extract student ID from URL
    studentId = qrValue.split('/student-id/')[1];
    // Get student directly by ID
    try {
      const studentDocRef = doc(db, 'students', studentId);
      const studentDocSnap = await getDoc(studentDocRef);
      if (studentDocSnap.exists()) {
        const data = studentDocSnap.data() as any;
        return {
          id: studentDocSnap.id,
          studentId: data.studentId || studentDocSnap.id,
          name: data.name,
          email: data.email,
          grade: data.grade,
          age: data.age,
          parentEmail: data.parentEmail,
          photoUrl: data.photoUrl,
          qrValue: data.qrValue,
          hasQR: data.hasQR || false,
          createdAt: data.createdAt?.toDate() || new Date(),
          createdBy: data.createdBy,
          status: data.status || 'active',
          userId: data.userId
        } as Student;
      }
    } catch (error) {
      console.error('Error fetching student by ID:', error);
      return null;
    }
  }
  
  // Fallback to searching by qrValue field
  const q = query(collection(db, 'students'), where('qrValue', '==', qrValue));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) {
    return null;
  }
  
  const docSnap = querySnapshot.docs[0];
  return {
    id: docSnap.id,
    ...docSnap.data(),
    createdAt: docSnap.data().createdAt?.toDate() || new Date()
  } as Student;
};

function generateQRCodeValue(): string {
  return `STUDENT_${uuidv4().toUpperCase()}`;
}