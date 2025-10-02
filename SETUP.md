# Millenium School Management System Setup

## Admin Account Setup

### Option 1: Automatic Setup (Recommended)
1. In your browser console (F12 → Console), run:
```javascript
// Import and run the setup function
import('./src/setup/adminSetup.js').then(module => module.setupInitialAdmin());
```

### Option 2: Manual Firebase Console Setup
1. Go to Firebase Console → Authentication → Users
2. Click "Add User"
3. Email: Abbasabdulkadir526@gmail.com
4. Password: [Your secure password]
5. Go to Firestore → Create collection "users"
6. Add document with the user's UID:
```json
{
  "name": "System Administrator",
  "email": "Abbasabdulkadir526@gmail.com", 
  "role": "admin",
  "createdAt": "2025-10-02T00:00:00.000Z",
  "status": "active"
}
```

### Option 3: Use Admin Dashboard (After first login)
1. Login with any temporary admin credentials
2. Go to Admin Dashboard → Create User
3. Create additional admin/teacher/parent/student accounts

## Login Credentials
- **Admin Email**: Abbasabdulkadir526@gmail.com
- **Password**: [Your chosen password]

## Firebase Configuration
Make sure your `.env` file has the correct Firebase credentials for your project.

## Notes
- The system uses proper Firebase Authentication
- User profiles are stored in Firestore
- Role-based access control is implemented
- All user creation happens through Firebase Auth + Firestore