import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as FirebaseUser, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { User } from '../types';

interface AuthContextType {
  user: FirebaseUser | null;
  profile: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          const profileDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (profileDoc.exists()) {
            const profileData = profileDoc.data();
            
            // Handle different date formats
            let createdAtDate: Date;
            if (profileData.createdAt) {
              if (typeof profileData.createdAt.toDate === 'function') {
                // Firestore Timestamp
                createdAtDate = profileData.createdAt.toDate();
              } else if (profileData.createdAt instanceof Date) {
                // Already a Date object
                createdAtDate = profileData.createdAt;
              } else if (typeof profileData.createdAt === 'string') {
                // String date
                createdAtDate = new Date(profileData.createdAt);
              } else {
                // Fallback to current date
                createdAtDate = new Date();
              }
            } else {
              createdAtDate = new Date();
            }
            
            setProfile({
              uid: firebaseUser.uid,
              email: firebaseUser.email!,
              role: profileData.role,
              name: profileData.name,
              createdAt: createdAtDate
            });
          } else {
            // User profile doesn't exist in Firestore
            console.warn('User profile not found in Firestore for:', firebaseUser.email);
            setProfile(null);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value = {
    user,
    profile,
    loading,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};