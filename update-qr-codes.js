// This script will regenerate QR codes for all existing students
// Run this script using: node update-qr-codes.js

const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, updateDoc, doc } = require('firebase/firestore');

// Firebase configuration
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Function to update QR codes for all students
async function updateQrCodes() {
  try {
    console.log('Starting QR code update process...');
    
    // Get all students from Firestore
    const studentsSnapshot = await getDocs(collection(db, 'students'));
    const students = studentsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    console.log(`Found ${students.length} students to update`);
    
    // Base URL for the application - update this to your production URL when deployed
    const baseUrl = process.env.APP_URL || 'http://localhost:5173';
    
    // Update each student with a new QR code URL
    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      const qrValue = `${baseUrl}/student-id/${student.id}`;
      
      // Update the student record
      await updateDoc(doc(db, 'students', student.id), {
        qrValue: qrValue,
        hasQR: true
      });
      
      console.log(`Updated QR code for student ${student.name} (${i + 1}/${students.length})`);
    }
    
    console.log('QR code update completed successfully!');
  } catch (error) {
    console.error('Error updating QR codes:', error);
  }
}

// Run the update function
updateQrCodes();