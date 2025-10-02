// Test script for verifying student authentication and QR code functionality
// Run using: node test-functionality.js

const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, addDoc, getDocs, doc, getDoc, query, where } = require('firebase/firestore');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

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
const auth = getAuth(app);
const db = getFirestore(app);

// Test student data
const testStudent = {
  name: 'Test Student',
  email: 'teststudent@example.com',
  password: 'Test123!',
  grade: '10',
  age: 15,
  parentEmail: 'parent@example.com'
};

// Test steps
async function runTests() {
  try {
    console.log('====== STARTING FUNCTIONALITY TESTS ======');
    
    // 1. Create test student user
    console.log('\n1. Creating test student user...');
    const userCredential = await createUserWithEmailAndPassword(auth, testStudent.email, testStudent.password);
    const userId = userCredential.user.uid;
    console.log(`Created user with ID: ${userId}`);
    
    // 2. Add user to Firestore users collection
    console.log('\n2. Adding user to Firestore users collection...');
    await addDoc(collection(db, 'users'), {
      uid: userId,
      email: testStudent.email,
      role: 'student',
      name: testStudent.name,
      createdAt: new Date()
    });
    console.log('Added user to users collection');
    
    // 3. Create student record
    console.log('\n3. Creating student record...');
    const studentRecord = {
      name: testStudent.name,
      email: testStudent.email,
      grade: testStudent.grade,
      age: testStudent.age,
      parentEmail: testStudent.parentEmail,
      createdBy: 'test-script',
      createdAt: new Date(),
      userId: userId,
      studentId: `STUDENT_${Date.now()}`,
      status: 'active',
      hasQR: false
    };
    
    const studentDocRef = await addDoc(collection(db, 'students'), studentRecord);
    const studentId = studentDocRef.id;
    console.log(`Created student record with ID: ${studentId}`);
    
    // 4. Generate QR code with URL
    console.log('\n4. Generating QR code with URL...');
    const baseUrl = process.env.APP_URL || 'http://localhost:5173';
    const qrValue = `${baseUrl}/student-id/${studentId}`;
    
    // Update student with QR value
    await updateDoc(doc(db, 'students', studentId), {
      qrValue: qrValue,
      hasQR: true
    });
    
    // Generate QR code image
    const qrPath = path.join(__dirname, 'test-qr-code.png');
    await QRCode.toFile(qrPath, qrValue);
    console.log(`QR code generated at ${qrPath}`);
    console.log(`QR code value: ${qrValue}`);
    
    // 5. Test login
    console.log('\n5. Testing student login...');
    await signOut(auth); // Sign out first
    await signInWithEmailAndPassword(auth, testStudent.email, testStudent.password);
    console.log('Student login successful');
    
    // 6. Test student fetching by userId
    console.log('\n6. Testing student fetching by userId...');
    const studentsQuery = query(collection(db, 'students'), where('userId', '==', userId));
    const querySnapshot = await getDocs(studentsQuery);
    
    if (!querySnapshot.empty) {
      console.log('Student successfully fetched by userId');
    } else {
      console.log('ERROR: Student not found by userId');
    }
    
    // 7. Test student fetching by email (fallback)
    console.log('\n7. Testing student fetching by email (fallback)...');
    const emailQuery = query(collection(db, 'students'), where('email', '==', testStudent.email));
    const emailQuerySnapshot = await getDocs(emailQuery);
    
    if (!emailQuerySnapshot.empty) {
      console.log('Student successfully fetched by email');
    } else {
      console.log('ERROR: Student not found by email');
    }
    
    console.log('\n====== ALL TESTS COMPLETED ======');
    console.log(`\nSummary:
- Test student created: ${testStudent.email} / ${testStudent.password}
- QR code URL: ${qrValue}
- QR code file: ${qrPath}
- Student ID: ${studentId}
- User ID: ${userId}

To complete testing:
1. Use the application to log in with the test student credentials
2. Scan the QR code to verify it redirects to the student ID page
3. Check that all student data is displayed correctly`);
    
  } catch (error) {
    console.error('Error during testing:', error);
  }
}

// Run tests
runTests();