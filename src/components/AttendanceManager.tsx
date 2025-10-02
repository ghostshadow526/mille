import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getStudents } from '../services/studentService';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Student, AttendanceRecord } from '../types';
import QRAttendanceScanner from './QRAttendanceScanner';

const AttendanceManager: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadAttendanceForDate(selectedDate);
    }
  }, [selectedDate]);

  const loadStudents = async () => {
    try {
      const studentsData = await getStudents();
      setStudents(studentsData);
    } catch (error) {
      setError('Failed to load students');
    }
  };

  const loadAttendanceForDate = async (date: string) => {
    try {
      const q = query(
        collection(db, 'attendance'),
        where('date', '==', date)
      );
      const querySnapshot = await getDocs(q);
      const records = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        markedAt: doc.data().markedAt?.toDate() || new Date()
      })) as AttendanceRecord[];
      setAttendanceRecords(records);
    } catch (error) {
      console.error('Error loading attendance:', error);
    }
  };

  const markAttendance = async (studentId: string, status: 'present' | 'absent' | 'late') => {
    if (!user) return;
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const student = students.find(s => s.id === studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      // Check if attendance already exists for this student and date
      const existingRecord = attendanceRecords.find(r => r.studentId === studentId);
      
      if (existingRecord) {
        setError(`Attendance already marked for ${student.name} on this date`);
        setLoading(false);
        return;
      }

      const attendanceData: Omit<AttendanceRecord, 'id'> = {
        studentId: studentId,
        studentName: student.name,
        date: selectedDate,
        status: status,
        markedBy: user.uid,
        markedAt: new Date()
      };

      await addDoc(collection(db, 'attendance'), attendanceData);
      setSuccess(`Marked ${student.name} as ${status}`);
      loadAttendanceForDate(selectedDate);
    } catch (error: any) {
      console.error('Error marking attendance:', error);
      setError(error.message || 'Failed to mark attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleQRScanSuccess = (student: Student) => {
    markAttendance(student.id, 'present');
    setShowQRScanner(false);
  };

  const getAttendanceStatus = (studentId: string): 'present' | 'absent' | 'late' | null => {
    const record = attendanceRecords.find(r => r.studentId === studentId);
    return record ? record.status : null;
  };

  return (
    <div className="attendance-manager">
      <div className="attendance-header">
        <h3>Attendance Management</h3>
        <div className="date-controls">
          <label htmlFor="attendance-date">Date:</label>
          <input
            id="attendance-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
          />
        </div>
        <button 
          onClick={() => setShowQRScanner(true)} 
          className="btn secondary"
          disabled={loading}
        >
          📱 Scan QR Code
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="attendance-summary">
        <div className="summary-stats">
          <div className="stat">
            <span className="stat-label">Total Students:</span>
            <span className="stat-value">{students.length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Present:</span>
            <span className="stat-value present">
              {attendanceRecords.filter(r => r.status === 'present').length}
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">Absent:</span>
            <span className="stat-value absent">
              {attendanceRecords.filter(r => r.status === 'absent').length}
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">Late:</span>
            <span className="stat-value late">
              {attendanceRecords.filter(r => r.status === 'late').length}
            </span>
          </div>
        </div>
      </div>

      <div className="students-attendance-list">
        {students.map(student => {
          const status = getAttendanceStatus(student.id);
          return (
            <div key={student.id} className={`student-attendance-item ${status || 'unmarked'}`}>
              <div className="student-info">
                <img 
                  src={student.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}`} 
                  alt={student.name}
                  className="student-avatar"
                />
                <div className="student-details">
                  <h4>{student.name}</h4>
                  <p>Grade {student.grade} | Age {student.age}</p>
                  {student.hasQR && <span className="qr-indicator">📱 QR Available</span>}
                </div>
              </div>
              
              <div className="attendance-controls">
                {status ? (
                  <div className={`status-badge ${status}`}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </div>
                ) : (
                  <div className="mark-buttons">
                    <button
                      onClick={() => markAttendance(student.id, 'present')}
                      className="btn small present"
                      disabled={loading}
                    >
                      Present
                    </button>
                    <button
                      onClick={() => markAttendance(student.id, 'late')}
                      className="btn small late"
                      disabled={loading}
                    >
                      Late
                    </button>
                    <button
                      onClick={() => markAttendance(student.id, 'absent')}
                      className="btn small absent"
                      disabled={loading}
                    >
                      Absent
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {students.length === 0 && (
        <div className="empty-state">
          <p>No students found. Create some students first.</p>
        </div>
      )}

      {showQRScanner && (
        <div className="modal-overlay" onClick={() => setShowQRScanner(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Scan Student QR Code</h3>
              <button onClick={() => setShowQRScanner(false)}>×</button>
            </div>
            <div className="modal-body">
              <QRAttendanceScanner onScanSuccess={handleQRScanSuccess} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceManager;