# ClinicFlow AI - Intelligent Clinic Queue System

ClinicFlow AI is a professional-grade clinic management system designed to streamline patient registration, appointment scheduling, and real-time queue tracking. It leverages Google's Gemini AI for intelligent patient triage and priority management.

## Key Features

### 1. Intelligent Triage (AI Powered)
- **Gemini AI Integration**: Automatically analyzes patient symptoms and medical history during appointment booking.
- **Priority Suggestion**: Assigns priority levels (Low, Medium, High, Emergency) based on medical urgency.
- **Clinical Summaries**: Generates brief summaries for medical staff to review before the patient enters.

### 2. Real-Time Queue Management
- **Live Updates**: Patients and admins see queue status changes instantly via Firebase WebSockets.
- **Wait Time Estimation**: Automatically calculates estimated wait times based on queue length.
- **Dynamic Priority**: Admins can reorder the queue based on medical necessity.

### 3. Professional Admin Dashboard
- **Patient Management**: Centralized database of patient profiles and medical history.
- **Appointment Tracking**: Manage confirmed, pending, and completed visits.
- **Queue Control**: Start consultations, mark patients as done, and manage flow with a single click.

### 4. Secure Patient Portal
- **Google Authentication**: Secure, enterprise-grade login.
- **Profile Management**: Patients can maintain their medical history for better AI triage.
- **Status Tracking**: Patients can check their position in the queue from any device.

## Technical Architecture

- **Frontend**: React 19 with Tailwind CSS 4.
- **Real-time Database**: Firebase Firestore for instant synchronization.
- **Authentication**: Firebase Auth (Google Provider).
- **AI Engine**: Google Gemini 3 Flash for low-latency triage.
- **Animations**: Motion (formerly Framer Motion) for a smooth, professional UX.

## Security & Privacy

ClinicFlow AI is built with a security-first architecture to protect sensitive patient data.

- **Role-Based Access Control (RBAC)**: Strict Firestore rules ensure patients can only see their own data, while admins and staff have appropriate oversight.
- **Data Encryption**: All data is encrypted in transit (TLS 1.2+) and at rest (AES-256) via Firebase infrastructure.
- **Secure Authentication**: Enterprise-grade login via Google Identity Platform.
- **Detailed Security Overview**: For more information on our security measures, please refer to the [SECURITY.md](./SECURITY.md) file.

## Setup Instructions

1. **Environment Variables**:
   - `GEMINI_API_KEY`: Required for AI triage features.
2. **Firebase Configuration**:
   - Ensure `firebase-applet-config.json` is correctly populated with your Firebase project credentials.
3. **Admin Access**:
   - The user with email `umugishaone@gmail.com` is automatically granted Admin privileges.

---
*Built with Google AI Studio Build*
