import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import NavigationHeader from '../components/NavigationHeader';
import LibrarySection from '../components/LibrarySection';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { getStudents } from '../services/studentService';
import { Student, AttendanceRecord, ExamResult } from '../types';

const StudentDashboard: React.FC = () => {
  const { profile } = useAuth();
  const [activeSection, setActiveSection] = useState<'overview' | 'attendance' | 'results' | 'library'>('overview');
  const [studentData, setStudentData] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      loadStudentData();
    }
  }, [profile]);

  const loadStudentData = async () => {
    if (!profile?.uid || profile.role !== 'student') {
      console.log('No profile UID found or not a student role');
      setLoading(false);
      return;
    }
    
    try {
      console.log('Loading student data for userId:', profile.uid);
      
      // Use the same student service as admin/teacher dashboards for consistency
      const allStudents = await getStudents();
      console.log('All students loaded:', allStudents.length);
      
      // Debug: Log all students and their info
      console.log('All students details:', allStudents.map(s => ({
        id: s.id,
        name: s.name,
        email: s.email,
        userId: s.userId
      })));
      console.log('Current user profile:', {
        uid: profile.uid,
        email: profile.email,
        role: profile.role
      });
      
      // Find student by userId match (new authentication method) or email fallback
      let student = allStudents.find(s => s.userId === profile.uid);
      console.log('Student found by userId:', student);
      
      // Fallback: if no userId match, try email matching for existing students
      if (!student && profile.email) {
        console.log('No userId match found, trying email fallback for:', profile.email);
        student = allStudents.find(s => s.email === profile.email);
        if (student) {
          console.log('Student found via email fallback:', student);
        } else {
          console.log('No student found via email fallback either');
        }
      }
      
      if (student) {
        console.log('Student found:', student);
        setStudentData(student);
        
        // Load attendance for this student
        const attendanceQuery = query(
          collection(db, 'attendance'),
          where('studentId', '==', student.id)
        );
        const attendanceSnapshot = await getDocs(attendanceQuery);
        const attendanceData = attendanceSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          markedAt: doc.data().markedAt?.toDate() || new Date()
        })) as AttendanceRecord[];
        
        // Load results for this student
        const resultsQuery = query(
          collection(db, 'results'),
          where('studentId', '==', student.id)
        );
        const resultsSnapshot = await getDocs(resultsQuery);
        const resultsData = resultsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date()
        })) as ExamResult[];
        
        setAttendance(attendanceData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setResults(resultsData.sort((a, b) => new Date(b.examDate).getTime() - new Date(a.examDate).getTime()));
      } else {
        console.log('No student found with userId:', profile.uid);
        setStudentData(null);
      }
    } catch (error) {
      console.error('Error loading student data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceRate = () => {
    if (attendance.length === 0) return 0;
    const presentCount = attendance.filter(record => record.status === 'present').length;
    return Math.round((presentCount / attendance.length) * 100);
  };

  const getAverageGrade = () => {
    if (results.length === 0) return 0;
    const totalGrade = results.reduce((sum, result) => sum + (result.score / result.totalMarks * 100), 0);
    return Math.round(totalGrade / results.length);
  };

  return (
    <div className="dashboard">
      <NavigationHeader title="Student Dashboard" />
      
      <div className="dashboard-container">
        <div className="navigation-buttons">
          <button 
            className={activeSection === 'overview' ? 'active' : ''}
            onClick={() => setActiveSection('overview')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <path d="m9 9 4 4-4 4"></path>
            </svg>
            Dashboard
          </button>
          <button 
            className={activeSection === 'attendance' ? 'active' : ''}
            onClick={() => setActiveSection('attendance')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11H3l3-3-3-3h6v6Z"></path>
              <path d="M21 11h-6V21l3-3 3 3Z"></path>
            </svg>
            Attendance
          </button>
          <button 
            className={activeSection === 'results' ? 'active' : ''}
            onClick={() => setActiveSection('results')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14,2 14,8 20,8"></polyline>
            </svg>
            Results
          </button>

          <button 
            className={activeSection === 'library' ? 'active' : ''}
            onClick={() => setActiveSection('library')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
            </svg>
            Library
          </button>
        </div>

        <div className="content-area">
          {loading && (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p>Loading your data...</p>
            </div>
          )}
          
          {!loading && !studentData && (
            <div className="error-container">
              <h3>Student Profile Not Found</h3>
              <p>No student record found for your account. Please contact your administrator.</p>
            </div>
          )}
          
          {!loading && studentData && activeSection === 'overview' && (
            <div className="dashboard-overview">
              <div className="student-profile-header">
                <div className="profile-info">
                  <div className="profile-avatar">
                    {studentData.photoUrl ? (
                      <img src={studentData.photoUrl} alt={studentData.name} className="student-photo" />
                    ) : (
                      <div className="default-avatar">
                        {studentData.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="profile-details">
                    <h1>Welcome, {studentData.name}!</h1>
                    <p className="profile-subtitle">Grade: {studentData.grade} | Student ID: {studentData.id}</p>
                    <p className="profile-email">{studentData.email}</p>
                  </div>
                </div>
              </div>
              
              <div className="stats-grid">
                <div className="stat-card">
                  <h3>Attendance Rate</h3>
                  <div className="stat-number">{getAttendanceRate()}%</div>
                  <div className="stat-subtitle">{attendance.length} total records</div>
                </div>
                
                <div className="stat-card">
                  <h3>Average Grade</h3>
                  <div className="stat-number">{getAverageGrade()}%</div>
                  <div className="stat-subtitle">{results.length} exams taken</div>
                </div>
                
                <div className="stat-card">
                  <h3>Class Standing</h3>
                  <div className="stat-number">Grade {studentData.grade}</div>
                  <div className="stat-subtitle">Age: {studentData.age} years</div>
                </div>
                
                <div className="stat-card">  
                  <h3>Parent Contact</h3>
                  <div className="stat-number">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                      <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                  </div>
                  <div className="stat-subtitle">{studentData.parentEmail}</div>
                </div>
              </div>

              <div className="recent-activity">
                <h3>Recent Activity</h3>
                <div className="activity-list">
                  {attendance.slice(0, 3).map((record, index) => (
                    <div key={index} className="activity-item">
                      <span className={`activity-icon ${record.status === 'present' ? 'present' : 'absent'}`}>
                        {record.status === 'present' ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 6L9 17l-5-5"></path>
                          </svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        )}
                      </span>
                      <span className="activity-text">
                        {record.status === 'present' ? 'Present' : 'Absent'} on {new Date(record.date).toLocaleDateString()}
                      </span>
                      <span className="activity-time">{new Date(record.markedAt).toLocaleDateString()}</span>
                    </div>
                  ))}
                  {results.slice(0, 2).map((result, index) => (
                    <div key={`result-${index}`} className="activity-item">
                      <span className="activity-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="20" x2="18" y2="10"></line>
                          <line x1="12" y1="20" x2="12" y2="4"></line>
                          <line x1="6" y1="20" x2="6" y2="14"></line>
                        </svg>
                      </span>
                      <span className="activity-text">
                        {result.subject}: {Math.round(result.score / result.totalMarks * 100)}% - {result.grade}
                      </span>
                      <span className="activity-time">{new Date(result.examDate).toLocaleDateString()}</span>
                    </div>
                  ))}
                  {attendance.length === 0 && results.length === 0 && (
                    <div className="activity-item">
                      <span className="activity-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                      </span>
                      <span className="activity-text">No recent activity</span>
                      <span className="activity-time">-</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && studentData && activeSection === 'attendance' && (
            <div className="attendance-section">
              <div className="section-header">
                <h2>My Attendance</h2>
                <p>Track your attendance record</p>
              </div>
              
              <div className="attendance-summary">
                <div className="summary-stats">
                  <div className="summary-stat">
                    <span className="stat-label">Total Days:</span>
                    <span className="stat-value">{attendance.length}</span>
                  </div>
                  <div className="summary-stat">
                    <span className="stat-label">Present:</span>
                    <span className="stat-value present">{attendance.filter(r => r.status === 'present').length}</span>
                  </div>
                  <div className="summary-stat">
                    <span className="stat-label">Absent:</span>
                    <span className="stat-value absent">{attendance.filter(r => r.status === 'absent').length}</span>
                  </div>
                  <div className="summary-stat">
                    <span className="stat-label">Rate:</span>
                    <span className="stat-value">{getAttendanceRate()}%</span>
                  </div>
                </div>
              </div>
              
              <div className="attendance-list">
                {attendance.map((record) => (
                  <div key={record.id} className={`attendance-record ${record.status}`}>
                    <div className="record-date">
                      {new Date(record.date).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </div>
                    <div className="record-status">
                      <span className={`status-badge ${record.status}`}>
                        {record.status === 'present' ? (
                          <>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="inline-icon">
                              <path d="M20 6L9 17l-5-5"></path>
                            </svg> Present
                          </>
                        ) : (
                          <>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="inline-icon">
                              <line x1="18" y1="6" x2="6" y2="18"></line>
                              <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg> Absent
                          </>
                        )}
                      </span>
                    </div>
                    <div className="record-time">
                      Marked at: {new Date(record.markedAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
                
                {attendance.length === 0 && (
                  <div className="empty-state">
                    <h3>No Attendance Records</h3>
                    <p>No attendance has been recorded yet.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {!loading && studentData && activeSection === 'results' && (
            <div className="results-section">
              <div className="section-header">
                <h2>My Exam Results</h2>
                <p>View your academic performance</p>
              </div>
              
              <div className="results-summary">
                <div className="summary-stats">
                  <div className="summary-stat">
                    <span className="stat-label">Total Exams:</span>
                    <span className="stat-value">{results.length}</span>
                  </div>
                  <div className="summary-stat">
                    <span className="stat-label">Average Score:</span>
                    <span className="stat-value">{getAverageGrade()}%</span>
                  </div>
                  <div className="summary-stat">
                    <span className="stat-label">Highest Score:</span>
                    <span className="stat-value">{results.length > 0 ? Math.max(...results.map(r => Math.round(r.score / r.totalMarks * 100))) : 0}%</span>
                  </div>
                  <div className="summary-stat">
                    <span className="stat-label">Latest Score:</span>
                    <span className="stat-value">{results.length > 0 ? Math.round(results[0].score / results[0].totalMarks * 100) : 0}%</span>
                  </div>
                </div>
              </div>
              
              <div className="results-list">
                {results.map((result) => (
                  <div key={result.id} className="result-card">
                    <div className="result-header">
                      <h3 className="result-subject">{result.subject}</h3>
                      <span className={`result-score ${(result.score / result.totalMarks * 100) >= 70 ? 'passing' : 'failing'}`}>
                        {Math.round(result.score / result.totalMarks * 100)}%
                      </span>
                    </div>
                    <div className="result-details">
                      <div className="result-info">
                        <span className="result-date">{new Date(result.examDate).toLocaleDateString()}</span>
                      </div>
                      <div className="result-breakdown">
                        <span>Score: {result.score}/{result.totalMarks}</span>
                        <span className="result-grade">Grade: {result.grade}</span>
                      </div>
                    </div>
                  </div>
                ))}
                
                {results.length === 0 && (
                  <div className="empty-state">
                    <h3>No Exam Results</h3>
                    <p>No exam results have been recorded yet.</p>
                  </div>
                )}
              </div>
            </div>
          )}



          {!loading && studentData && activeSection === 'library' && (
            <LibrarySection />
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;