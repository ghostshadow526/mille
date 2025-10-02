# Millenium School Management System

A comprehensive school management system for Millenium School, built with React, Firebase, and Vite.

## Features

- Role-based authentication (admin, teacher, parent, student)
- Student management
- Attendance tracking
- Exam results management
- Library section with Gutendex API integration
- QR code-based student ID cards with scanning functionality

## QR Code Student ID System

The system includes QR code functionality that allows students to be identified by scanning a QR code. When scanned, the QR code directs to a web page displaying the student's ID card and details.

### Updating QR Codes

To update QR codes for all existing students:

1. Copy `.env.example` to `.env` and fill in your Firebase configuration
2. Run the QR code update script:

```bash
npm run update-qr
```

This will update all existing students with QR codes that point to their ID card pages.

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run test functionality
npm run test-functionality
```

## Student ID Cards

Student ID cards are accessible via the URL pattern:

```
/student-id/:studentId
```

These URLs are embedded in QR codes generated for each student. Scanning a student's QR code will direct to their ID card page.
