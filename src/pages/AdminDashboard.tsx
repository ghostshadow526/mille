import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import NavigationHeader from '../components/NavigationHeader';

import { getStudents, createStudent, deleteStudent, generateQRForStudent } from '../services/studentService';
import { getTeachers, getAllUsers } from '../services/userService';
import { Student, User } from '../types';
import QRCodeDisplay from '../components/QRCodeDisplay';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<'overview' | 'students' | 'users' | 'create-student' | 'create-user'>('overview');
  const [students, setStudents] = useState<Student[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'teachers'>('all');
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedQRValue, setSelectedQRValue] = useState('');

  // Form states
  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    grade: '',
    age: '',
    parentEmail: '',
    password: '',
    photo: null as File | null
  });

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'teacher' as 'teacher' | 'parent' | 'student'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [studentsData, usersData, teachersData] = await Promise.all([
        getStudents(),
        getAllUsers(),
        getTeachers()
      ]);
      
      setStudents(studentsData);
      setUsers(usersData);
      setTeachers(teachersData);
      
      setError('');
    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load data from Firebase');
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const studentsData = await getStudents();
      setStudents(studentsData);
    } catch (error) {
      setError('Failed to load students');
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Step 1: Create Firebase Auth account for the student
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        studentForm.email,
        studentForm.password
      );
      const firebaseUser = userCredential.user;

      // Step 2: Create user profile in Firestore
      await setDoc(doc(db, 'users', firebaseUser.uid), {
        uid: firebaseUser.uid,
        email: studentForm.email,
        name: studentForm.name,
        role: 'student' as const,
        createdAt: new Date(),
        status: 'active'
      });

      // Step 3: Create student record with reference to user
      const newStudent = await createStudent({
        name: studentForm.name,
        email: studentForm.email,
        grade: studentForm.grade,
        age: parseInt(studentForm.age),
        parentEmail: studentForm.parentEmail,
        photo: studentForm.photo || undefined,
        createdBy: user!.uid,
        hasQR: true, // Admin-created students get QR by default
        userId: firebaseUser.uid // Link student to Firebase user
      });

      setSuccess(`Student "${studentForm.name}" created successfully with login account!`);
      setStudentForm({ name: '', email: '', grade: '', age: '', parentEmail: '', password: '', photo: null });
      loadData(); // Reload all data to show the new student
    } catch (error: any) {
      setError(error.message || 'Failed to create student account');
      console.error('Error creating student:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, userForm.email, userForm.password);
      const firebaseUser = userCredential.user;

      // Create user profile in Firestore
      await setDoc(doc(db, 'users', firebaseUser.uid), {
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
        createdAt: new Date(),
        createdBy: user?.uid,
        status: 'active'
      });

      setSuccess(`${userForm.role.charAt(0).toUpperCase() + userForm.role.slice(1)} account created successfully!`);
      setUserForm({ name: '', email: '', password: '', role: 'teacher' });
    } catch (error: any) {
      let errorMessage = 'Failed to create user';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Email is already registered';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async (studentId: string) => {
    try {
      const qrValue = await generateQRForStudent(studentId);
      setSelectedQRValue(qrValue);
      setShowQRModal(true);
      loadStudents();
    } catch (error) {
      setError('Failed to generate QR code');
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await deleteStudent(studentId);
        setSuccess('Student deleted successfully');
        loadStudents();
      } catch (error) {
        setError('Failed to delete student');
      }
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Are you sure you want to remove this user?')) {
      try {
        // Note: In a real app, you'd want to delete from both Firestore and Firebase Auth
        // For now, we'll just remove from Firestore
        await deleteDoc(doc(db, 'users', userId));
        setSuccess('User removed successfully');
        loadData(); // Reload all data
      } catch (error) {
        setError('Failed to remove user');
        console.error('Error removing user:', error);
      }
    }
  };

  const renderOverview = () => (
    <div className="dashboard-overview">
      {loading && (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading data from Firebase...</p>
        </div>
      )}
      
      {!loading && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Students</h3>
              <p className="stat-number">{students.length}</p>
              <p className="stat-detail">Active students in system</p>
            </div>
            <div className="stat-card">
              <h3>Teachers</h3>
              <p className="stat-number">{teachers.length}</p>
              <p className="stat-detail">Registered teachers</p>
            </div>
            <div className="stat-card">
              <h3>Students with QR</h3>
              <p className="stat-number">{students.filter(s => s.hasQR).length}</p>
              <p className="stat-detail">QR codes generated</p>
            </div>
            <div className="stat-card">
              <h3>Total Users</h3>
              <p className="stat-number">{users.length}</p>
              <p className="stat-detail">All system users</p>
            </div>
            <div className="stat-card">
              <h3>Active Grades</h3>
              <p className="stat-number">{new Set(students.map(s => s.grade)).size}</p>
              <p className="stat-detail">Different grade levels</p>
            </div>
            <div className="stat-card">
              <h3>Firebase Status</h3>
              <p className="stat-number" style={{color: '#16a34a'}}>✓</p>
              <p className="stat-detail">Connected to milliniem-86b63</p>
            </div>
          </div>
          
          <div className="quick-actions">
            <h3>Quick Actions</h3>
            <div className="action-buttons">
              <button onClick={() => setActiveSection('create-student')} className="action-btn primary">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="currentColor"/>
                </svg>
                Create Student
              </button>
              <button onClick={() => setActiveSection('create-user')} className="action-btn secondary">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M16 4C18.21 4 20 5.79 20 8C20 10.21 18.21 12 16 12C13.79 12 12 10.21 12 8C12 5.79 13.79 4 16 4ZM8 4C10.21 4 12 5.79 12 8C12 10.21 10.21 12 8 12C5.79 12 4 10.21 4 8C4 5.79 5.79 4 8 4Z" fill="currentColor"/>
                </svg>
                Create User
              </button>
              <button onClick={() => setActiveSection('students')} className="action-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3L1 9L12 15L21 11.09V17H23V9L12 3ZM5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" fill="currentColor"/>
                </svg>
                Manage Students
              </button>
              <button onClick={() => setActiveSection('users')} className="action-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M16 4C18.21 4 20 5.79 20 8C20 10.21 18.21 12 16 12C13.79 12 12 10.21 12 8C12 5.79 13.79 4 16 4ZM8 4C10.21 4 12 5.79 12 8C12 10.21 10.21 12 8 12C5.79 12 4 10.21 4 8C4 5.79 5.79 4 8 4Z" fill="currentColor"/>
                </svg>
                Manage Users
              </button>
            </div>
          </div>

          {error && (
            <div className="error-message">
              <strong>Error:</strong> {error}
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderStudents = () => (
    <div className="students-section">
      <div className="section-header">
        <h3>All Students</h3>
        <button onClick={() => setActiveSection('create-student')} className="btn primary">
          Add Student
        </button>
      </div>
      
      <div className="students-grid-compact">
        {students.map(student => (
          <div key={student.id} className="student-card-compact">
            <div className="student-photo-compact">
              <img 
                src={student.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=3b82f6&color=ffffff&size=80&rounded=true`} 
                alt={student.name}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=3b82f6&color=ffffff&size=80&rounded=true`;
                }}
              />
            </div>
            <div className="student-info-compact">
              <h4>{student.name}</h4>
              <div className="student-details">
                <span className="grade-badge">Grade {student.grade}</span>
                <span className="age-badge">Age {student.age}</span>
                <span className={`qr-badge ${student.hasQR ? 'active' : 'inactive'}`}>
                  {student.hasQR ? '✓ QR' : '✗ No QR'}
                </span>
              </div>
              <p className="student-email">{student.email}</p>
            </div>
            <div className="student-actions-compact">
              {!student.hasQR && (
                <button 
                  onClick={() => handleGenerateQR(student.id)}
                  className="btn-compact primary"
                  title="Generate QR Code"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M3 11H11V3H3V11ZM5 5H9V9H5V5ZM13 3V11H21V3H13ZM19 9H15V5H19V9ZM3 21H11V13H3V21ZM5 15H9V19H5V15ZM13 13H15V15H13V13ZM17 13H19V15H17V13ZM19 17H21V19H19V17ZM15 15H17V17H15V15ZM13 17H15V19H13V17ZM15 19H17V21H15V19ZM17 19H19V21H17V19Z" fill="currentColor"/>
                  </svg>
                </button>
              )}
              {student.hasQR && (
                <button 
                  onClick={() => {
                    setSelectedQRValue(student.qrValue!);
                    setShowQRModal(true);
                  }}
                  className="btn-compact secondary"
                  title="View QR Code"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M12 9C10.34 9 9 10.34 9 12C9 13.66 10.34 15 12 15C13.66 15 15 13.66 15 12C15 10.34 13.66 9 12 9ZM12 17C9.24 17 7 14.76 7 12C7 9.24 9.24 7 12 7C14.76 7 17 9.24 17 12C17 14.76 14.76 17 12 17ZM12 5C7 5 2.73 8.11 1 12.5C2.73 16.89 7 20 12 20C17 20 21.27 16.89 23 12.5C21.27 8.11 17 5 12 5Z" fill="currentColor"/>
                  </svg>
                </button>
              )}
              <button 
                onClick={() => handleDeleteStudent(student.id)}
                className="btn-compact danger"
                title="Delete Student"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z" fill="currentColor"/>
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderCreateStudent = () => (
    <div className="create-section">
      <h3>Create New Student</h3>
      <form onSubmit={handleCreateStudent} className="create-form">
        <div className="form-row">
          <div className="form-group">
            <label>Name</label>
            <input
              type="text"
              value={studentForm.name}
              onChange={(e) => setStudentForm({...studentForm, name: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={studentForm.email}
              onChange={(e) => setStudentForm({...studentForm, email: e.target.value})}
              required
            />
          </div>
        </div>
        
        <div className="form-group">
          <label>Password (for student login)</label>
          <input
            type="password"
            value={studentForm.password}
            onChange={(e) => setStudentForm({...studentForm, password: e.target.value})}
            required
            minLength={6}
            placeholder="Minimum 6 characters"
          />
          <small className="form-hint">This password will be used by the student to login</small>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>Grade</label>
            <input
              type="text"
              value={studentForm.grade}
              onChange={(e) => setStudentForm({...studentForm, grade: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Age</label>
            <input
              type="number"
              value={studentForm.age}
              onChange={(e) => setStudentForm({...studentForm, age: e.target.value})}
              required
            />
          </div>
        </div>
        
        <div className="form-group">
          <label>Parent Email</label>
          <input
            type="email"
            value={studentForm.parentEmail}
            onChange={(e) => setStudentForm({...studentForm, parentEmail: e.target.value})}
            required
          />
        </div>
        
        <div className="form-group">
          <label>Student Photo (Optional)</label>
          <div className="photo-upload-container">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setStudentForm({...studentForm, photo: e.target.files?.[0] || null})}
              className="photo-input"
              id="student-photo"
            />
            <label htmlFor="student-photo" className="photo-upload-label">
              {studentForm.photo ? (
                <div className="photo-preview">
                  <img 
                    src={URL.createObjectURL(studentForm.photo)} 
                    alt="Preview" 
                    className="preview-image"
                  />
                  <span className="change-photo">Change Photo</span>
                </div>
              ) : (
                <div className="photo-placeholder">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                    <path d="M14.25 9C14.25 10.24 13.24 11.25 12 11.25C10.76 11.25 9.75 10.24 9.75 9C9.75 7.76 10.76 6.75 12 6.75C13.24 6.75 14.25 7.76 14.25 9ZM3 18V6C3 4.9 3.9 4 5 4H19C20.1 4 21 4.9 21 6V18C21 19.1 20.1 20 19 20H5C3.9 20 3 19.1 3 18ZM5 18H19L15.5 13.5L12.5 17L9.5 13.5L5 18Z" fill="currentColor"/>
                  </svg>
                  <span>Upload Student Photo</span>
                  <small>Images will be stored in ImageKit</small>
                </div>
              )}
            </label>
          </div>
        </div>
        
        <button type="submit" disabled={loading} className="btn primary">
          {loading ? 'Creating...' : 'Create Student (with QR)'}
        </button>
      </form>
    </div>
  );

  const renderUsersSection = () => (
    <div className="users-section">
      <div className="section-header">
        <h3>All Users & Teachers</h3>
        <button onClick={() => setActiveSection('create-user')} className="btn primary">
          Add User
        </button>
      </div>
      
      <div className="users-tabs">
        <button 
          className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Users ({users.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'teachers' ? 'active' : ''}`}
          onClick={() => setActiveTab('teachers')}
        >
          Teachers ({teachers.length})
        </button>
      </div>

      <div className="users-grid">
        {(activeTab === 'all' ? users : teachers).map(user => (
          <div key={user.uid} className="user-card">
            <div className="user-photo">
              <img 
                src={user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.email)}&background=random`} 
                alt={user.name || user.email} 
              />
            </div>
            <div className="user-info">
              <h4>{user.name || 'No Name'}</h4>
              <p>Email: {user.email}</p>
              <p>Role: <span className={`role-badge ${user.role}`}>{user.role}</span></p>
              {user.createdAt && (
                <p>Joined: {new Date(user.createdAt).toLocaleDateString()}</p>
              )}
              <div className="auth-status">
                <span className={`auth-badge ${user.uid ? 'verified' : 'pending'}`}>
                  {user.uid ? 'Firebase Auth ✓' : 'Pending Auth'}
                </span>
              </div>
            </div>
            <div className="user-actions">
              {user.role === 'student' && user.studentId && (
                <button 
                  onClick={() => {
                    const student = students.find(s => s.id === user.studentId);
                    if (student?.hasQR) {
                      setSelectedQRValue(student.qrCode!);
                      setShowQRModal(true);
                    }
                  }}
                  className="btn secondary small"
                  disabled={!students.find(s => s.id === user.studentId)?.hasQR}
                >
                  View QR
                </button>
              )}
              <button 
                onClick={() => handleDeleteUser(user.uid)}
                className="btn danger small"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {(activeTab === 'all' ? users : teachers).length === 0 && (
        <div className="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
            <path d="M16 4C18.21 4 20 5.79 20 8C20 10.21 18.21 12 16 12C13.79 12 12 10.21 12 8C12 5.79 13.79 4 16 4ZM8 4C10.21 4 12 5.79 12 8C12 10.21 10.21 12 8 12C5.79 12 4 10.21 4 8C4 5.79 5.79 4 8 4Z" fill="currentColor"/>
          </svg>
          <h4>No {activeTab === 'all' ? 'users' : 'teachers'} found</h4>
          <p>Create your first {activeTab === 'all' ? 'user' : 'teacher'} to get started.</p>
          <button onClick={() => setActiveSection('create-user')} className="btn primary">
            Create {activeTab === 'all' ? 'User' : 'Teacher'}
          </button>
        </div>
      )}
    </div>
  );

  const renderCreateUser = () => (
    <div className="create-section">
      <h3>Create New User</h3>
      <form onSubmit={handleCreateUser} className="create-form">
        <div className="form-row">
          <div className="form-group">
            <label>Name</label>
            <input
              type="text"
              value={userForm.name}
              onChange={(e) => setUserForm({...userForm, name: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm({...userForm, email: e.target.value})}
              required
            />
          </div>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={userForm.password}
              onChange={(e) => setUserForm({...userForm, password: e.target.value})}
              required
              minLength={6}
            />
          </div>
          <div className="form-group">
            <label>Role</label>
            <select
              value={userForm.role}
              onChange={(e) => setUserForm({...userForm, role: e.target.value as 'teacher' | 'parent' | 'student'})}
            >
              <option value="teacher">Teacher</option>
              <option value="parent">Parent</option>
              <option value="student">Student</option>
            </select>
          </div>
        </div>
        
        <button type="submit" disabled={loading} className="btn primary">
          {loading ? 'Creating...' : 'Create User'}
        </button>
      </form>
    </div>
  );

  return (
    <div className="dashboard">
      <NavigationHeader title="Admin Dashboard" showBackButton={false} />
      
      <div className="dashboard-content">
        <nav className="dashboard-nav">
          <button 
            className={activeSection === 'overview' ? 'active' : ''}
            onClick={() => setActiveSection('overview')}
          >
            Overview
          </button>
          <button 
            className={activeSection === 'students' ? 'active' : ''}
            onClick={() => setActiveSection('students')}
          >
            Manage Students
          </button>
          <button 
            className={activeSection === 'create-student' ? 'active' : ''}
            onClick={() => setActiveSection('create-student')}
          >
            Create Student
          </button>
          <button 
            className={activeSection === 'users' ? 'active' : ''}
            onClick={() => setActiveSection('users')}
          >
            Manage Users
          </button>
          <button 
            className={activeSection === 'create-user' ? 'active' : ''}
            onClick={() => setActiveSection('create-user')}
          >
            Create User
          </button>
        </nav>

        <main className="dashboard-main">
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          
          {activeSection === 'overview' && renderOverview()}
          {activeSection === 'students' && renderStudents()}
          {activeSection === 'users' && renderUsersSection()}
          {activeSection === 'create-student' && renderCreateStudent()}
          {activeSection === 'create-user' && renderCreateUser()}
        </main>
      </div>

      {showQRModal && (
        <div className="modal-overlay" onClick={() => setShowQRModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Student QR Code</h3>
              <button onClick={() => setShowQRModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <QRCodeDisplay value={selectedQRValue} size={200} />
              <p className="qr-instructions">
                Students can use this QR code for attendance and identification.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;