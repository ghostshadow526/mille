import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Student } from '../types';
import NavigationHeader from '../components/NavigationHeader';

const StudentProfile: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStudent();
  }, [studentId]);

  const loadStudent = async () => {
    if (!studentId) {
      setError('Student ID not provided');
      setLoading(false);
      return;
    }

    try {
      const studentDoc = await getDoc(doc(db, 'students', studentId));
      
      if (studentDoc.exists()) {
        const studentData = {
          id: studentDoc.id,
          ...studentDoc.data(),
          createdAt: studentDoc.data().createdAt?.toDate() || new Date()
        } as Student;
        setStudent(studentData);
      } else {
        setError('Student not found');
      }
    } catch (error) {
      console.error('Error loading student:', error);
      setError('Failed to load student profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="student-profile-page">
        <NavigationHeader title="Student Profile" />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading student profile...</p>
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="student-profile-page">
        <NavigationHeader title="Student Profile" />
        <div className="error-container">
          <h3>Profile Not Found</h3>
          <p>{error || 'This student profile does not exist or is no longer available.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="student-profile-page">
      <NavigationHeader title="Student Profile" />
      
      <div className="profile-content">
        <div className="profile-header">
          <div className="profile-photo-large">
            <img 
              src={student.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&size=300`} 
              alt={student.name}
              className="student-photo"
            />
          </div>
          <div className="profile-info">
            <h1>{student.name}</h1>
            <div className="info-grid">
              <div className="info-item">
                <span className="label">Grade:</span>
                <span className="value">{student.grade}</span>
              </div>
              <div className="info-item">
                <span className="label">Age:</span>
                <span className="value">{student.age} years</span>
              </div>
              <div className="info-item">
                <span className="label">Student ID:</span>
                <span className="value">{student.id}</span>
              </div>
              <div className="info-item">
                <span className="label">Registration Date:</span>
                <span className="value">{student.createdAt.toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-sections">
          <div className="section">
            <h3>Contact Information</h3>
            <div className="contact-info">
              <div className="contact-item">
                <span className="contact-label">Student Email:</span>
                <span className="contact-value">{student.email}</span>
              </div>
              <div className="contact-item">
                <span className="contact-label">Parent Email:</span>
                <span className="contact-value">{student.parentEmail}</span>
              </div>
            </div>
          </div>

          <div className="section">
            <h3>School Information</h3>
            <div className="school-info">
              <div className="info-item">
                <span className="label">Current Grade:</span>
                <span className="value">{student.grade}</span>
              </div>
              <div className="info-item">
                <span className="label">QR Code Status:</span>
                <span className={`qr-status ${student.hasQR ? 'active' : 'inactive'}`}>
                  {student.hasQR ? 'Active' : 'Not Available'}
                </span>
              </div>
            </div>
          </div>

          <div className="section">
            <h3>About</h3>
            <div className="about-section">
              <p>
                This is the public profile for {student.name}, a Grade {student.grade} student 
                at Millenium School. This profile was created on {student.createdAt.toLocaleDateString()}.
              </p>
              {student.hasQR && (
                <p className="qr-note">
                  This student has an active QR code for school identification and attendance purposes.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="profile-footer">
          <p className="footer-text">
            🎓 Millenium School Management System
          </p>
          <p className="privacy-note">
            This is a public student profile. For privacy and security, detailed academic information is not displayed.
          </p>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;