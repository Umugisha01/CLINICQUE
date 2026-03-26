import React from 'react';
import { motion } from 'motion/react';
import { LogOut, User, Activity, Calendar, Users, LayoutDashboard } from 'lucide-react';
import { auth, logOut } from '../firebase';
import { UserProfile } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  user: UserProfile | null;
  loading: boolean;
}

export default function Layout({ children, user, loading }: LayoutProps) {
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#E4E3E0]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-[#141414] border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans">
      <nav className="border-b border-[#141414] bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <Activity className="w-6 h-6" />
              <span className="font-bold text-xl tracking-tight uppercase">ClinicFlow AI</span>
            </div>
            
            {user && (
              <div className="flex items-center gap-6">
                <div className="hidden md:flex items-center gap-4 text-xs font-mono uppercase tracking-widest">
                  <span className="opacity-50">Logged in as:</span>
                  <span className="font-bold">{user.displayName} ({user.role})</span>
                </div>
                <button
                  onClick={logOut}
                  className="p-2 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors rounded-full"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
