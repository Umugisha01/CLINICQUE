import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, signIn, handleFirestoreError, OperationType } from './firebase';
import { UserProfile } from './types';
import Layout from './components/Layout';
import AdminDashboard from './components/AdminDashboard';
import PatientPortal from './components/PatientPortal';
import { motion } from 'motion/react';
import { Activity, ShieldCheck, AlertCircle } from 'lucide-react';

// Error Boundary Component
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error) errorMessage = `Security Error: ${parsed.error}`;
      } catch (e) {
        errorMessage = this.state.error.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center p-4 font-sans">
          <div className="bg-white border border-[#141414] p-8 max-w-md w-full space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="w-6 h-6" />
              <h2 className="text-xl font-bold uppercase tracking-tighter">Application Error</h2>
            </div>
            <p className="text-xs font-mono uppercase opacity-70 leading-relaxed">
              {errorMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-[#141414] text-[#E4E3E0] text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-opacity"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const docRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            setUser(docSnap.data() as UserProfile);
          } else {
            // Default to patient role for new users
            // Unless they are the specific admin email
            const isAdmin = firebaseUser.email === "umugishaone@gmail.com";
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'Anonymous',
              role: isAdmin ? 'admin' : 'patient',
              createdAt: new Date().toISOString()
            };
            await setDoc(docRef, newUser);
            setUser(newUser);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (!user && !loading) {
    return (
      <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white border border-[#141414] p-12 space-y-8 text-center"
        >
          <div className="flex justify-center">
            <Activity className="w-12 h-12" />
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tighter uppercase">ClinicFlow AI</h1>
            <p className="text-xs font-mono uppercase tracking-widest opacity-50">Intelligent Queue Management</p>
          </div>
          <button
            onClick={signIn}
            className="w-full bg-[#141414] text-[#E4E3E0] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-opacity flex items-center justify-center gap-3"
          >
            <ShieldCheck className="w-4 h-4" />
            Secure Google Login
          </button>
          <p className="text-[10px] font-mono opacity-30 uppercase">
            Professional Grade • HIPAA Compliant Design • AI Powered
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Layout user={user} loading={loading}>
        {(user?.role === 'admin' || user?.role === 'staff') ? (
          <AdminDashboard />
        ) : (
          user && <PatientPortal user={user} />
        )}
      </Layout>
    </ErrorBoundary>
  );
}
