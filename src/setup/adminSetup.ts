// Admin Setup Script for Millenium School Management System
// Run this once to create the initial admin user

import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export const setupInitialAdmin = async () => {
  try {
    // Create the initial admin user with your credentials
    const adminEmail = 'Abbasabdulkadir526@gmail.com';
    const adminPassword = 'YourSecurePassword123'; // Replace with your actual password
    
    console.log('Creating initial admin user...');
    
    const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
    const firebaseUser = userCredential.user;

    // Create admin profile in Firestore
    await setDoc(doc(db, 'users', firebaseUser.uid), {
      name: 'System Administrator',
      email: adminEmail,
      role: 'admin',
      createdAt: new Date(),
      status: 'active',
      isInitialAdmin: true
    });

    console.log('✅ Initial admin user created successfully!');
    console.log('Email:', adminEmail);
    console.log('You can now login with your credentials');
    
    return true;
  } catch (error: any) {
    if (error.code === 'auth/email-already-in-use') {
      console.log('ℹ️ Admin user already exists');
      return true;
    }
    console.error('❌ Error creating admin user:', error.message);
    return false;
  }
};

// Uncomment and run this in your app initialization if needed
// setupInitialAdmin();