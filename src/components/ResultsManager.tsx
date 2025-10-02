import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getStudents } from '../services/studentService';
import { collection, addDoc, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Student, ExamResult } from '../types';

const ResultsManager: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Form state
  const [resultForm, setResultForm] = useState({
    studentId: '',
    subject: '',
    score: '',
    totalMarks: '',
    grade: 'A' as 'A' | 'B' | 'C' | 'D' | 'E' | 'F',
    examDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    loadStudents();
    loadResults();
  }, []);

  const loadStudents = async () => {
    try {
      const studentsData = await getStudents();
      setStudents(studentsData);
    } catch (error) {
      setError('Failed to load students');
    }
  };

  const loadResults = async () => {
    try {
      const q = query(collection(db, 'results'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const resultsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      })) as ExamResult[];
      setResults(resultsData);
    } catch (error) {
      console.error('Error loading results:', error);
    }
  };

  const handleAddResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const student = students.find(s => s.id === resultForm.studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      const resultData: Omit<ExamResult, 'id'> = {
        studentId: resultForm.studentId,
        studentName: student.name,
        subject: resultForm.subject,
        score: parseInt(resultForm.score),
        totalMarks: parseInt(resultForm.totalMarks),
        grade: resultForm.grade,
        examDate: resultForm.examDate,
        createdBy: user.uid,
        createdAt: new Date()
      };

      await addDoc(collection(db, 'results'), resultData);
      setSuccess(`Added result for ${student.name} in ${resultForm.subject}`);
      setResultForm({
        studentId: '',
        subject: '',
        score: '',
        totalMarks: '',
        grade: 'A',
        examDate: new Date().toISOString().split('T')[0]
      });
      setShowAddForm(false);
      loadResults();
    } catch (error: any) {
      console.error('Error adding result:', error);
      setError(error.message || 'Failed to add result');
    } finally {
      setLoading(false);
    }
  };

  const calculateGrade = (score: number, totalMarks: number): 'A' | 'B' | 'C' | 'D' | 'E' | 'F' => {
    const percentage = (score / totalMarks) * 100;
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    if (percentage >= 50) return 'E';
    return 'F';
  };

  const handleScoreChange = (score: string, totalMarks: string) => {
    if (score && totalMarks) {
      const calculatedGrade = calculateGrade(parseInt(score), parseInt(totalMarks));
      setResultForm(prev => ({ ...prev, score, grade: calculatedGrade }));
    } else {
      setResultForm(prev => ({ ...prev, score }));
    }
  };

  const renderAddForm = () => (
    <div className="add-result-form">
      <h4>Add Exam Result</h4>
      <form onSubmit={handleAddResult}>
        <div className="form-row">
          <div className="form-group">
            <label>Student</label>
            <select
              value={resultForm.studentId}
              onChange={(e) => setResultForm({...resultForm, studentId: e.target.value})}
              required
            >
              <option value="">Select Student</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.name} - Grade {student.grade}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Subject</label>
            <input
              type="text"
              value={resultForm.subject}
              onChange={(e) => setResultForm({...resultForm, subject: e.target.value})}
              placeholder="e.g., Mathematics, English"
              required
            />
          </div>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>Score</label>
            <input
              type="number"
              value={resultForm.score}
              onChange={(e) => handleScoreChange(e.target.value, resultForm.totalMarks)}
              min="0"
              required
            />
          </div>
          <div className="form-group">
            <label>Total Marks</label>
            <input
              type="number"
              value={resultForm.totalMarks}
              onChange={(e) => {
                setResultForm({...resultForm, totalMarks: e.target.value});
                if (resultForm.score) {
                  handleScoreChange(resultForm.score, e.target.value);
                }
              }}
              min="1"
              required
            />
          </div>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label>Grade</label>
            <select
              value={resultForm.grade}
              onChange={(e) => setResultForm({...resultForm, grade: e.target.value as 'A' | 'B' | 'C' | 'D' | 'E' | 'F'})}
            >
              <option value="A">A (90-100%)</option>
              <option value="B">B (80-89%)</option>
              <option value="C">C (70-79%)</option>
              <option value="D">D (60-69%)</option>
              <option value="E">E (50-59%)</option>
              <option value="F">F (Below 50%)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Exam Date</label>
            <input
              type="date"
              value={resultForm.examDate}
              onChange={(e) => setResultForm({...resultForm, examDate: e.target.value})}
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </div>
        </div>
        
        <div className="form-actions">
          <button type="submit" disabled={loading} className="btn primary">
            {loading ? 'Adding...' : 'Add Result'}
          </button>
          <button type="button" onClick={() => setShowAddForm(false)} className="btn secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <div className="results-manager">
      <div className="results-header">
        <h3>Exam Results Management</h3>
        <button 
          onClick={() => setShowAddForm(!showAddForm)} 
          className="btn primary"
        >
          {showAddForm ? 'Cancel' : 'Add Result'}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {showAddForm && renderAddForm()}

      <div className="results-summary">
        <div className="summary-stats">
          <div className="stat">
            <span className="stat-label">Total Results:</span>
            <span className="stat-value">{results.length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Subjects:</span>
            <span className="stat-value">{new Set(results.map(r => r.subject)).size}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Average Grade:</span>
            <span className="stat-value">
              {results.length > 0 ? (() => {
                const gradeValues = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
                const avg = results.reduce((sum, r) => sum + gradeValues[r.grade], 0) / results.length;
                const grades = ['F', 'E', 'D', 'C', 'B', 'A'];
                return grades[Math.round(avg)];
              })() : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      <div className="results-table">
        <div className="table-header">
          <div>Student</div>
          <div>Subject</div>
          <div>Score</div>
          <div>Grade</div>
          <div>Date</div>
          <div>Percentage</div>
        </div>
        
        {results.map(result => {
          const percentage = ((result.score / result.totalMarks) * 100).toFixed(1);
          return (
            <div key={result.id} className="table-row">
              <div className="student-cell">
                <span className="student-name">{result.studentName}</span>
              </div>
              <div>{result.subject}</div>
              <div>{result.score}/{result.totalMarks}</div>
              <div className={`grade-cell grade-${result.grade.toLowerCase()}`}>
                {result.grade}
              </div>
              <div>{result.examDate}</div>
              <div className="percentage">{percentage}%</div>
            </div>
          );
        })}
      </div>

      {results.length === 0 && (
        <div className="empty-state">
          <p>No exam results recorded yet. Add the first result!</p>
        </div>
      )}
    </div>
  );
};

export default ResultsManager;