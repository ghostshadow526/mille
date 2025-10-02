import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Student } from '../types';
import NavigationHeader from './NavigationHeader';

const StudentIDCard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStudent = async () => {
      if (!id) {
        setError('No student ID provided');
        setLoading(false);
        return;
      }

      try {
        const studentDoc = await getDoc(doc(db, 'students', id));
        
        if (studentDoc.exists()) {
          const studentData = studentDoc.data();
          setStudent({
            id: studentDoc.id,
            ...studentData,
            createdAt: studentData.createdAt?.toDate() || new Date()
          } as Student);
        } else {
          setError('Student not found');
        }
      } catch (err) {
        console.error('Error fetching student:', err);
        setError('Error loading student data');
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [id]);

  if (loading) {
    return (
      <div className="id-card-page">
        <NavigationHeader title="Student ID Card" />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading student information...</p>
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="id-card-page">
        <NavigationHeader title="Student ID Card" />
        <div className="error-container">
          <h3>Error</h3>
          <p>{error || 'Failed to load student data'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="id-card-page">
      <NavigationHeader title="Student ID" />
      
      <div className="id-card-container">
        <div className="id-card">
          <div className="id-card-header">
            <h2>Student Identification Card</h2>
            <p className="id-card-school">Millenium School</p>
          </div>
          
          <div className="id-card-content">
            <div className="id-card-photo">
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.name} />
              ) : (
                <div className="id-card-default-avatar">
                  {student.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            
            <div className="id-card-details">
              <h3>{student.name}</h3>
              <p className="id-card-id">ID: {student.studentId || student.id}</p>
              <p className="id-card-grade">Grade: {student.grade}</p>
              <p className="id-card-info">Age: {student.age} years</p>
              <p className="id-card-email">{student.email}</p>
            </div>
          </div>
          
          <div className="id-card-footer">
            <p className="id-card-issue-date">Issued: {new Date().toLocaleDateString()}</p>
            <div className="id-card-barcode"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentIDCard;