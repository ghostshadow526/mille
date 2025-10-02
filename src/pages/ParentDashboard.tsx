import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import NavigationHeader from '../components/NavigationHeader';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Student, AttendanceRecord, ExamResult } from '../types';

const ParentDashboard: React.FC = () => {
  const { profile } = useAuth();
  const [children, setChildren] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChild, setSelectedChild] = useState<string>('');

  useEffect(() => {
    loadChildren();
  }, [profile]);

  useEffect(() => {
    if (selectedChild) {
      loadChildData(selectedChild);
    }
  }, [selectedChild]);

  const loadChildren = async () => {
    if (!profile?.email) return;
    
    try {
      const q = query(
        collection(db, 'students'),
        where('parentEmail', '==', profile.email)
      );
      const querySnapshot = await getDocs(q);
      const childrenData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      })) as Student[];
      
      setChildren(childrenData);
      if (childrenData.length > 0 && !selectedChild) {
        setSelectedChild(childrenData[0].id);
      }
    } catch (error) {
      console.error('Error loading children:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChildData = async (childId: string) => {
    try {
      // Load attendance
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('studentId', '==', childId)
      );
      const attendanceSnapshot = await getDocs(attendanceQuery);
      const attendanceData = attendanceSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        markedAt: doc.data().markedAt?.toDate() || new Date()
      })) as AttendanceRecord[];
      
      // Load results
      const resultsQuery = query(
        collection(db, 'results'),
        where('studentId', '==', childId)
      );
      const resultsSnapshot = await getDocs(resultsQuery);
      const resultsData = resultsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      })) as ExamResult[];
      
      setAttendance(attendanceData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      setResults(resultsData.sort((a, b) => new Date(b.examDate).getTime() - new Date(a.examDate).getTime()));
    } catch (error) {
      console.error('Error loading child data:', error);
    }
  };

  const selectedChildData = children.find(child => child.id === selectedChild);
  const recentAttendance = attendance.slice(0, 5);
  const recentResults = results.slice(0, 5);

  if (loading) {
    return (
      <div className="dashboard">
        <NavigationHeader title="Parent Dashboard" showBackButton={false} />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading your children's data...</p>
        </div>
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="dashboard">
        <NavigationHeader title="Parent Dashboard" showBackButton={false} />
        <div className="empty-state">
          <h3>No children found</h3>
          <p>No students are registered with your email address ({profile?.email}).</p>
          <p>Please contact the school administration to register your children.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <NavigationHeader title="Parent Dashboard" showBackButton={false} />
      
      <div className="dashboard-content">
        <div className="parent-header">
          <h2>Welcome, {profile?.name}</h2>
          <div className="child-selector">
            <label htmlFor="child-select">Select Child:</label>
            <select 
              id="child-select"
              value={selectedChild}
              onChange={(e) => setSelectedChild(e.target.value)}
              className="child-select"
            >
              {children.map(child => (
                <option key={child.id} value={child.id}>
                  {child.name} - Grade {child.grade}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedChildData && (
          <div className="child-overview">
            <div className="child-card">
              <div className="child-photo">
                <img 
                  src={selectedChildData.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedChildData.name)}`} 
                  alt={selectedChildData.name} 
                />
              </div>
              <div className="child-info">
                <h3>{selectedChildData.name}</h3>
                <p>Grade: {selectedChildData.grade}</p>
                <p>Age: {selectedChildData.age}</p>
                <p>Email: {selectedChildData.email}</p>
                <div className="qr-status">
                  {selectedChildData.hasQR ? (
                    <span className="qr-badge active">QR Code Active</span>
                  ) : (
                    <span className="qr-badge inactive">No QR Code</span>
                  )}
                </div>
              </div>
            </div>

            <div className="stats-row">
              <div className="stat-card">
                <h4>Total Attendance</h4>
                <p className="stat-number">{attendance.length}</p>
              </div>
              <div className="stat-card">
                <h4>Present Days</h4>
                <p className="stat-number">{attendance.filter(a => a.status === 'present').length}</p>
              </div>
              <div className="stat-card">
                <h4>Total Results</h4>
                <p className="stat-number">{results.length}</p>
              </div>
              <div className="stat-card">
                <h4>Average Grade</h4>
                <p className="stat-number">
                  {results.length > 0 ? (
                    (() => {
                      const gradeValues = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
                      const avg = results.reduce((sum, r) => sum + gradeValues[r.grade], 0) / results.length;
                      const grades = ['F', 'E', 'D', 'C', 'B', 'A'];
                      return grades[Math.round(avg)];
                    })()
                  ) : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="data-sections">
          <div className="section">
            <h3>Recent Attendance</h3>
            {recentAttendance.length > 0 ? (
              <div className="attendance-list">
                {recentAttendance.map(record => (
                  <div key={record.id} className="attendance-item">
                    <div className="date">{record.date}</div>
                    <div className={`status ${record.status}`}>
                      {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-data">No attendance records yet</p>
            )}
          </div>

          <div className="section">
            <h3>Recent Results</h3>
            {recentResults.length > 0 ? (
              <div className="results-list">
                {recentResults.map(result => (
                  <div key={result.id} className="result-item">
                    <div className="subject">{result.subject}</div>
                    <div className="score">{result.score}/{result.totalMarks}</div>
                    <div className={`grade grade-${result.grade.toLowerCase()}`}>
                      {result.grade}
                    </div>
                    <div className="date">{result.examDate}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-data">No exam results yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParentDashboard;