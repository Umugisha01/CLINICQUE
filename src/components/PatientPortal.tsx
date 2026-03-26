import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, doc, getDoc, setDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Appointment, QueueEntry, PatientProfile, UserProfile, Doctor } from '../types';
import { motion } from 'motion/react';
import { Calendar, Clock, Activity, Sparkles, Send, User, Stethoscope, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { getAiTriage } from '../services/geminiService';

interface PatientPortalProps {
  user: UserProfile;
}

export default function PatientPortal({ user }: PatientPortalProps) {
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [queueStatus, setQueueStatus] = useState<QueueEntry | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form state
  const [formData, setFormData] = useState({
    fullName: user.displayName || '',
    dateOfBirth: '',
    gender: 'other',
    phone: '',
    medicalHistory: '',
    reason: '',
    doctorId: '',
    type: 'Consultation' as const,
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '09:00'
  });

  useEffect(() => {
    const fetchProfile = async () => {
      const docRef = doc(db, 'patients', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as PatientProfile;
        setPatientProfile(data);
        setFormData(prev => ({ ...prev, ...data }));
      }
      setLoading(false);
    };

    fetchProfile();

    const qDoctors = query(collection(db, 'doctors'), orderBy('name', 'asc'));
    const unsubscribeDoctors = onSnapshot(qDoctors, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Doctor));
      setDoctors(docs);
      if (docs.length > 0 && !formData.doctorId) {
        setFormData(prev => ({ ...prev, doctorId: docs[0].id! }));
      }
    });

    const qAppointments = query(collection(db, 'appointments'), where('patientId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubscribeAppointments = onSnapshot(qAppointments, (snapshot) => {
      setAppointments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment)));
    });

    const qQueue = query(collection(db, 'queue'), where('patientId', '==', user.uid));
    const unsubscribeQueue = onSnapshot(qQueue, (snapshot) => {
      if (!snapshot.empty) {
        setQueueStatus({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as QueueEntry);
      } else {
        setQueueStatus(null);
      }
    });

    return () => {
      unsubscribeDoctors();
      unsubscribeAppointments();
      unsubscribeQueue();
    };
  }, [user.uid]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const profile: PatientProfile = {
      uid: user.uid,
      fullName: formData.fullName,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      phone: formData.phone,
      medicalHistory: formData.medicalHistory,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'patients', user.uid), profile);
    setPatientProfile(profile);
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.doctorId) {
      alert("Please select a doctor.");
      return;
    }
    setIsBooking(true);

    const selectedDoctor = doctors.find(d => d.id === formData.doctorId);

    // AI Triage
    const triage = await getAiTriage(formData.reason, patientProfile?.medicalHistory || "");

    const appointment: Appointment = {
      patientId: user.uid,
      patientName: formData.fullName,
      doctorId: formData.doctorId,
      doctorName: selectedDoctor?.name || 'Unknown',
      date: formData.date,
      time: formData.time,
      type: formData.type,
      status: 'pending',
      reason: formData.reason,
      aiTriage: triage.summary,
      priority: triage.priority,
      createdAt: new Date().toISOString()
    };

    await addDoc(collection(db, 'appointments'), appointment);
    setIsBooking(false);
    setFormData(prev => ({ ...prev, reason: '' }));
    alert("Appointment requested! Our AI has triaged your request for faster processing.");
  };

  if (loading) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome Section */}
      <div className="bg-white border border-[#141414] p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter uppercase mb-2">Welcome, {user.displayName}</h1>
          <p className="text-xs font-mono uppercase opacity-50 tracking-widest">Patient ID: {user.uid.slice(0, 8)}</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 text-green-700 text-[10px] font-mono uppercase">
          <ShieldCheck className="w-4 h-4" />
          Secure Patient Portal
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Status & Profile */}
        <div className="space-y-8 lg:col-span-1">
          {/* Queue Status */}
          {queueStatus && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-[#141414] text-[#E4E3E0] p-8 space-y-4"
            >
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono uppercase tracking-widest opacity-50">Current Status</span>
                <Activity className="w-5 h-5 text-green-400" />
              </div>
              <p className="text-4xl font-bold tracking-tighter uppercase">{queueStatus.status.replace('-', ' ')}</p>
              <div className="pt-4 border-t border-white/20">
                <p className="text-[10px] font-mono uppercase opacity-50">Estimated Wait Time</p>
                <p className="text-xl font-bold">~{queueStatus.estimatedWaitTime} Minutes</p>
              </div>
            </motion.div>
          )}

          {/* Profile Summary */}
          <div className="bg-white border border-[#141414] p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#141414] pb-2">
              <User className="w-4 h-4" />
              <h2 className="font-bold uppercase text-xs tracking-tight">Medical Profile</h2>
            </div>
            {patientProfile ? (
              <div className="space-y-3">
                <div>
                  <p className="text-[8px] font-mono uppercase opacity-50">Full Name</p>
                  <p className="text-sm font-bold">{patientProfile.fullName}</p>
                </div>
                <div>
                  <p className="text-[8px] font-mono uppercase opacity-50">Medical History</p>
                  <p className="text-xs italic line-clamp-3">{patientProfile.medicalHistory || 'None provided'}</p>
                </div>
                <button 
                  onClick={() => setPatientProfile(null)}
                  className="text-[10px] font-mono uppercase underline hover:opacity-70"
                >
                  Edit Profile
                </button>
              </div>
            ) : (
              <p className="text-[10px] italic opacity-50">Profile incomplete. Please fill the form below.</p>
            )}
          </div>
        </div>

        {/* Middle Column: Booking Form */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white border border-[#141414] p-8 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5" />
              <h2 className="font-bold uppercase tracking-tight">
                {!patientProfile ? 'Complete Your Profile' : 'Request New Appointment'}
              </h2>
            </div>
            
            {!patientProfile ? (
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Full Name</label>
                  <input
                    required
                    value={formData.fullName}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full p-3 border border-[#141414] text-sm focus:outline-none focus:bg-[#E4E3E0]/30"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">DOB</label>
                    <input
                      type="date"
                      required
                      value={formData.dateOfBirth}
                      onChange={e => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      className="w-full p-3 border border-[#141414] text-sm focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={e => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full p-3 border border-[#141414] text-sm focus:outline-none"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Medical History</label>
                  <textarea
                    value={formData.medicalHistory}
                    onChange={e => setFormData({ ...formData, medicalHistory: e.target.value })}
                    className="w-full p-3 border border-[#141414] text-sm focus:outline-none h-24"
                    placeholder="Allergies, chronic conditions..."
                  />
                </div>
                <button type="submit" className="w-full bg-[#141414] text-[#E4E3E0] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-opacity">
                  Save Profile & Continue
                </button>
              </form>
            ) : (
              <form onSubmit={handleBookAppointment} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Select Doctor</label>
                    <div className="relative">
                      <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-30" />
                      <select
                        required
                        value={formData.doctorId}
                        onChange={e => setFormData({ ...formData, doctorId: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 border border-[#141414] text-sm focus:outline-none appearance-none bg-white"
                      >
                        <option value="">Choose a doctor...</option>
                        {doctors.map(doc => (
                          <option key={doc.id} value={doc.id}>Dr. {doc.name} ({doc.specialization})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Appointment Type</label>
                    <select
                      value={formData.type}
                      onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                      className="w-full p-3 border border-[#141414] text-sm focus:outline-none"
                    >
                      <option value="Consultation">Consultation</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Emergency">Emergency</option>
                      <option value="Routine Checkup">Routine Checkup</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Symptoms / Reason for Visit</label>
                  <textarea
                    required
                    value={formData.reason}
                    onChange={e => setFormData({ ...formData, reason: e.target.value })}
                    className="w-full p-3 border border-[#141414] text-sm focus:outline-none h-32"
                    placeholder="Describe your symptoms in detail for AI triage..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Preferred Date</label>
                    <input
                      type="date"
                      required
                      min={format(new Date(), 'yyyy-MM-dd')}
                      value={formData.date}
                      onChange={e => setFormData({ ...formData, date: e.target.value })}
                      className="w-full p-3 border border-[#141414] text-sm focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Preferred Time</label>
                    <input
                      type="time"
                      required
                      value={formData.time}
                      onChange={e => setFormData({ ...formData, time: e.target.value })}
                      className="w-full p-3 border border-[#141414] text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <button 
                  disabled={isBooking}
                  type="submit" 
                  className="w-full bg-[#141414] text-[#E4E3E0] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {isBooking ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Submit Request with AI Triage
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* History Section */}
          <div className="bg-white border border-[#141414] p-8">
            <div className="flex items-center gap-2 mb-6">
              <Clock className="w-5 h-5" />
              <h2 className="font-bold uppercase tracking-tight">Appointment History</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appointments.length === 0 ? (
                <p className="col-span-2 text-center py-12 text-[10px] font-mono uppercase opacity-50">No appointments found</p>
              ) : (
                appointments.map((app) => (
                  <div key={app.id} className="p-4 border border-[#141414] space-y-3 hover:bg-[#E4E3E0]/20 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-sm uppercase">{app.date}</p>
                        <p className="text-[8px] font-mono uppercase opacity-50">Dr. {app.doctorName}</p>
                      </div>
                      <span className={`text-[8px] px-1 border border-[#141414] uppercase font-mono ${
                        app.status === 'confirmed' ? 'bg-green-100' : 
                        app.status === 'pending' ? 'bg-yellow-100' : 
                        app.status === 'rejected' ? 'bg-red-100' : 'bg-gray-100'
                      }`}>
                        {app.status}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono uppercase">
                      <span>{app.time} • {app.type}</span>
                      <span className="opacity-50">Priority: {app.priority}</span>
                    </div>
                    {app.rejectionReason && (
                      <div className="p-2 bg-red-50 border border-red-100 text-[10px] text-red-700 italic">
                        <AlertCircle className="w-3 h-3 inline mr-1" />
                        Rejection Reason: {app.rejectionReason}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { ShieldCheck } from 'lucide-react';
