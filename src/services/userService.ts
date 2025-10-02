import { collection, doc, setDoc, getDocs, query, where } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { User } from '../types';

interface CreateUserData {
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'teacher' | 'parent' | 'student';
}

export const createUser = async (userData: CreateUserData): Promise<User> => {
  // Create Firebase auth user
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    userData.email,
    userData.password
  );

  const user: User = {
    uid: userCredential.user.uid,
    email: userData.email,
    name: userData.name,
    role: userData.role,
    createdAt: new Date()
  };

  // Save user profile to Firestore
  await setDoc(doc(db, 'users', user.uid), user);

  return user;
};

export const getUsers = async (): Promise<User[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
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
      
      return {
        uid: doc.id,
        email: data.email,
        name: data.name || data.email || 'Unknown User',
        role: data.role,
        createdAt: createdAtDate,
        status: data.status || 'active'
      } as User;
    }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error fetching users:', error);
    throw new Error('Failed to fetch users');
  }
};

export const getUsersByRole = async (role: string): Promise<User[]> => {
  try {
    const q = query(collection(db, 'users'), where('role', '==', role));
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
      
      return {
        uid: doc.id,
        email: data.email,
        name: data.name || data.email || 'Unknown User',
        role: data.role,
        createdAt: createdAtDate,
        status: data.status || 'active'
      } as User;
    }).sort((a, b) => {
      const nameA = a.name || a.email || '';
      const nameB = b.name || b.email || '';
      return nameA.localeCompare(nameB);
    });
  } catch (error) {
    console.error(`Error fetching ${role}s:`, error);
    throw new Error(`Failed to fetch ${role}s`);
  }
};

// Helper function to get teachers specifically
export const getTeachers = async (): Promise<User[]> => {
  return getUsersByRole('teacher');
};

// Helper function to get all users with better formatting
export const getAllUsers = async (): Promise<User[]> => {
  return getUsers();
};

export const createAdminUser = async (email: string, password: string, name: string): Promise<User> => {
  return createUser({
    email,
    password,
    name,
    role: 'admin'
  });
};