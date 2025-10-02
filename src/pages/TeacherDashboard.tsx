import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import NavigationHeader from '../components/NavigationHeader';
import AttendanceManager from '../components/AttendanceManager';
import ResultsManager from '../components/ResultsManager';
import { getStudents, createStudent } from '../services/studentService';
import { Student } from '../types';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<'overview' | 'students' | 'attendance' | 'results' | 'create-student'>('overview');
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state for creating students
  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    grade: '',
    age: '',
    parentEmail: '',
    password: '',
    photo: null as File | null
  });

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      // Teachers should see ALL students in the system
      const studentsData = await getStudents();
      setStudents(studentsData);
    } catch (error) {
      console.error('Error loading students:', error);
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
      await createStudent({
        name: studentForm.name,
        email: studentForm.email,
        grade: studentForm.grade,
        age: parseInt(studentForm.age),
        parentEmail: studentForm.parentEmail,
        photo: studentForm.photo || undefined,
        createdBy: user!.uid,
        hasQR: false, // Teacher-created students don't get QR initially
        userId: firebaseUser.uid // Link student to Firebase user
      });

      setSuccess(`Student "${studentForm.name}" created successfully with login account!`);
      setStudentForm({ name: '', email: '', grade: '', age: '', parentEmail: '', password: '', photo: null });
      loadStudents();
    } catch (error: any) {
      setError(error.message || 'Failed to create student account');
    } finally {
      setLoading(false);
    }
  };

  const renderOverview = () => (
    <div className="dashboard-overview">
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Students</h3>
          <p className="stat-number">{students.length}</p>
          <p className="stat-detail">All students in system</p>
        </div>
        <div className="stat-card">
          <h3>Students with QR</h3>
          <p className="stat-number">{students.filter(s => s.hasQR).length}</p>
          <p className="stat-detail">QR codes available</p>
        </div>
        <div className="stat-card">
          <h3>Active Grades</h3>
          <p className="stat-number">{new Set(students.map(s => s.grade)).size}</p>
          <p className="stat-detail">Different grade levels</p>
        </div>
        <div className="stat-card">
          <h3>Average Age</h3>
          <p className="stat-number">
            {students.length > 0 ? Math.round(students.reduce((sum, s) => sum + s.age, 0) / students.length) : 0}
          </p>
          <p className="stat-detail">Years old</p>
        </div>
      </div>
      
      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="action-buttons">
          <button onClick={() => setActiveSection('create-student')} className="action-btn primary">
            🎓 Add Student
          </button>
          <button onClick={() => setActiveSection('attendance')} className="action-btn secondary">
            📅 Mark Attendance
          </button>
          <button onClick={() => setActiveSection('results')} className="action-btn">
            📊 Record Results
          </button>
        </div>
      </div>
    </div>
  );

  const renderStudents = () => (
    <div className="students-section">
      <div className="section-header">
        <h3>All Students ({students.length})</h3>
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
              <button 
                className="btn-compact secondary"
                title="View Student Details"
                onClick={() => {
                  // Teachers can view student details
                  console.log('View student details for:', student.name);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 9C10.34 9 9 10.34 9 12C9 13.66 10.34 15 12 15C13.66 15 15 13.66 15 12C15 10.34 13.66 9 12 9ZM12 17C9.24 17 7 14.76 7 12C7 9.24 9.24 7 12 7C14.76 7 17 9.24 17 12C17 14.76 14.76 17 12 17ZM12 5C7 5 2.73 8.11 1 12.5C2.73 16.89 7 20 12 20C17 20 21.27 16.89 23 12.5C21.27 8.11 17 5 12 5Z" fill="currentColor"/>
                </svg>
              </button>
              {student.hasQR && (
                <button 
                  className="btn-compact primary"
                  title="View QR Code"
                  onClick={() => {
                    // Teachers can view QR codes for attendance
                    console.log('View QR for:', student.name);
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M3 11H11V3H3V11ZM5 5H9V9H5V5ZM13 3V11H21V3H13ZM19 9H15V5H19V9ZM3 21H11V13H3V21ZM5 15H9V19H5V15ZM13 13H15V15H13V13ZM17 13H19V15H17V13ZM19 17H21V19H19V17ZM15 15H17V17H15V15ZM13 17H15V19H13V17ZM15 19H17V21H15V19ZM17 19H19V21H17V19Z" fill="currentColor"/>
                  </svg>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {students.length === 0 && (
        <div className="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
            <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="currentColor"/>
          </svg>
          <h4>No students found</h4>
          <p>There are no students in the system yet.</p>
          <button onClick={() => setActiveSection('create-student')} className="btn primary">
            Add First Student
          </button>
        </div>
      )}
    </div>
  );

  const renderCreateStudent = () => (
    <div className="create-section">
      <h3>Add New Student</h3>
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
        
        <div className="form-group">
          <label>Photo (Optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setStudentForm({...studentForm, photo: e.target.files?.[0] || null})}
          />
        </div>
        
        <button type="submit" disabled={loading} className="btn primary">
          {loading ? 'Creating...' : 'Add Student'}
        </button>
        
        <p className="form-note">
          Note: Students created by teachers don't get QR codes initially. Admins can generate QR codes later.
        </p>
      </form>
    </div>
  );

  return (
    <div className="dashboard">
      <NavigationHeader title="Teacher Dashboard" showBackButton={false} />
      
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
            All Students
          </button>
          <button 
            className={activeSection === 'attendance' ? 'active' : ''}
            onClick={() => setActiveSection('attendance')}
          >
            Attendance
          </button>
          <button 
            className={activeSection === 'results' ? 'active' : ''}
            onClick={() => setActiveSection('results')}
          >
            Results
          </button>
          <button 
            className={activeSection === 'create-student' ? 'active' : ''}
            onClick={() => setActiveSection('create-student')}
          >
            Add Student
          </button>
        </nav>

        <main className="dashboard-main">
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          
          {activeSection === 'overview' && renderOverview()}
          {activeSection === 'students' && renderStudents()}
          {activeSection === 'attendance' && <AttendanceManager />}
          {activeSection === 'results' && <ResultsManager />}
          {activeSection === 'create-student' && renderCreateStudent()}
        </main>
      </div>
    </div>
  );
};

export default TeacherDashboard;