import React, { useState, useRef, useEffect } from 'react';
import QrScanner from 'qr-scanner';
import { findStudentByQR } from '../services/studentService';
import { Student } from '../types';

interface QRAttendanceScannerProps {
  onScanSuccess: (student: Student) => void;
}

const QRAttendanceScanner: React.FC<QRAttendanceScannerProps> = ({ onScanSuccess }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [qrScanner, setQrScanner] = useState<QrScanner | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    startScanning();
    return () => {
      if (qrScanner) {
        qrScanner.destroy();
      }
    };
  }, []);

  const startScanning = async () => {
    if (!videoRef.current) return;

    try {
      setError('');
      setScanning(true);
      
      // Check if camera is available
      const hasCamera = await QrScanner.hasCamera();
      if (!hasCamera) {
        throw new Error('No camera found on this device');
      }

      const scanner = new QrScanner(
        videoRef.current,
        async (result) => {
          await handleScanResult(result.data);
        },
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
          preferredCamera: 'environment' // Use back camera if available
        }
      );

      await scanner.start();
      setQrScanner(scanner);
    } catch (error: any) {
      console.error('Error starting QR scanner:', error);
      setError(error.message || 'Failed to start camera. Please check permissions.');
      setScanning(false);
    }
  };

  const handleScanResult = async (qrValue: string) => {
    if (loading) return; // Prevent multiple scans
    
    setLoading(true);
    setError('');

    try {
      console.log('Scanned QR value:', qrValue);
      
      if (qrValue.includes('/student-id/')) {
        // If it's a direct URL to the student ID page, redirect to it
        console.log('QR code contains student ID URL, redirecting...');
        window.location.href = qrValue;
        return;
      }
      
      // Otherwise, find student by QR code value
      const student = await findStudentByQR(qrValue);
      
      if (student) {
        // Stop scanning on successful scan
        if (qrScanner) {
          qrScanner.stop();
        }
        setScanning(false);
        onScanSuccess(student);
      } else {
        setError('Student not found for this QR code');
        // Continue scanning after a brief delay
        setTimeout(() => {
          setError('');
          setLoading(false);
        }, 2000);
        return;
      }
    } catch (error: any) {
      console.error('Error processing QR scan:', error);
      setError('Error processing QR code');
      setTimeout(() => {
        setError('');
        setLoading(false);
      }, 2000);
      return;
    }
    
    setLoading(false);
  };

  const stopScanning = () => {
    if (qrScanner) {
      qrScanner.stop();
      setQrScanner(null);
    }
    setScanning(false);
  };

  return (
    <div className="qr-scanner-container">
      <div className="scanner-header">
        <h4>Scan Student QR Code</h4>
        <p>Point the camera at a student's QR code to mark attendance</p>
      </div>

      <div className="scanner-video-container">
        <video
          ref={videoRef}
          className="scanner-video"
          style={{ width: '100%', maxWidth: '400px', height: '300px' }}
        />
        
        {scanning && !error && (
          <div className="scanning-overlay">
            <div className="scan-frame"></div>
            <p className="scan-instruction">
              {loading ? 'Processing...' : 'Position QR code within the frame'}
            </p>
          </div>
        )}
        
        {error && (
          <div className="scanner-error">
            <p>{error}</p>
            <button onClick={startScanning} className="btn secondary small">
              Try Again
            </button>
          </div>
        )}
      </div>

      <div className="scanner-controls">
        {scanning ? (
          <button onClick={stopScanning} className="btn secondary">
            Stop Scanning
          </button>
        ) : (
          <button onClick={startScanning} className="btn primary">
            Start Scanning
          </button>
        )}
      </div>

      <div className="scanner-info">
        <h5>Instructions:</h5>
        <ul>
          <li>Allow camera permissions when prompted</li>
          <li>Hold the device steady</li>
          <li>Make sure the QR code is well-lit</li>
          <li>Position the QR code within the scanning frame</li>
        </ul>
      </div>
    </div>
  );
};

export default QRAttendanceScanner;