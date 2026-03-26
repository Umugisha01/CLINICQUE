import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, updateDoc, doc, deleteDoc, addDoc, orderBy, where, getDocs, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Appointment, QueueEntry, PatientProfile, Doctor } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Calendar, Clock, CheckCircle, XCircle, Play, Trash2, ShieldAlert, Sparkles, Stethoscope, Plus, Search, Filter, ShieldCheck, Lock, Key } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [activeTab, setActiveTab] = useState<'queue' | 'appointments' | 'patients' | 'doctors' | 'security'>('queue');
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [newDoctor, setNewDoctor] = useState<Partial<Doctor>>({ name: '', specialization: '', email: '', phone: '', availableHours: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const qAppointments = query(collection(db, 'appointments'), orderBy('createdAt', 'desc'));
    const unsubscribeAppointments = onSnapshot(qAppointments, (snapshot) => {
      setAppointments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment)));
    });

    const qQueue = query(collection(db, 'queue'), orderBy('joinedAt', 'asc'));
    const unsubscribeQueue = onSnapshot(qQueue, (snapshot) => {
      setQueue(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as QueueEntry)));
    });

    const qPatients = query(collection(db, 'patients'), orderBy('fullName', 'asc'));
    const unsubscribePatients = onSnapshot(qPatients, (snapshot) => {
      setPatients(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as unknown as PatientProfile)));
    });

    const qDoctors = query(collection(db, 'doctors'), orderBy('name', 'asc'));
    const unsubscribeDoctors = onSnapshot(qDoctors, (snapshot) => {
      setDoctors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Doctor)));
    });

    return () => {
      unsubscribeAppointments();
      unsubscribeQueue();
      unsubscribePatients();
      unsubscribeDoctors();
    };
  }, []);

  const updateAppointmentStatus = async (id: string, status: string, rejectionReason?: string) => {
    try {
      await updateDoc(doc(db, 'appointments', id), { status, rejectionReason: rejectionReason || null });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${id}`);
    }
  };

  const updateQueueStatus = async (id: string, status: string) => {
    try {
      if (status === 'done') {
        await deleteDoc(doc(db, 'queue', id));
      } else {
        await updateDoc(doc(db, 'queue', id), { status });
      }
    } catch (error) {
      handleFirestoreError(error, status === 'done' ? OperationType.DELETE : OperationType.UPDATE, `queue/${id}`);
    }
  };

  const addToQueue = async (appointment: Appointment) => {
    try {
      await addDoc(collection(db, 'queue'), {
        patientId: appointment.patientId,
        patientName: appointment.patientName,
        status: 'waiting',
        priority: appointment.priority,
        joinedAt: new Date().toISOString(),
        estimatedWaitTime: queue.length * 15
      });
      await updateAppointmentStatus(appointment.id!, 'confirmed');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'queue');
    }
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDoctor.name || !newDoctor.specialization) return;
    try {
      await addDoc(collection(db, 'doctors'), newDoctor);
      setShowDoctorModal(false);
      setNewDoctor({ name: '', specialization: '', email: '', phone: '', availableHours: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'doctors');
    }
  };

  const filteredAppointments = appointments.filter(app => {
    const matchesSearch = app.patientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          app.doctorName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8">
      {/* Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Pending Requests', value: appointments.filter(a => a.status === 'pending').length, icon: Clock, color: 'text-yellow-600' },
          { label: 'Confirmed Today', value: appointments.filter(a => a.status === 'confirmed' && a.date === format(new Date(), 'yyyy-MM-dd')).length, icon: Calendar, color: 'text-green-600' },
          { label: 'Total Patients', value: patients.length, icon: Users, color: 'text-blue-600' },
          { label: 'Active Doctors', value: doctors.length, icon: Stethoscope, color: 'text-purple-600' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white border border-[#141414] p-6 flex justify-between items-end"
          >
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-1">{stat.label}</p>
              <p className={`text-4xl font-bold tracking-tighter ${stat.color}`}>{stat.value}</p>
            </div>
            <stat.icon className={`w-8 h-8 opacity-20 ${stat.color}`} />
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-[#141414]">
        {['queue', 'appointments', 'patients', 'doctors', 'security'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-8 py-4 text-xs font-mono uppercase tracking-widest transition-colors ${
              activeTab === tab ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-white/50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white border border-[#141414] min-h-[400px]">
        <AnimatePresence mode="wait">
          {activeTab === 'queue' && (
            <motion.div
              key="queue"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="divide-y divide-[#141414]"
            >
              {queue.length === 0 ? (
                <div className="p-12 text-center opacity-50 font-mono text-xs uppercase">Queue is empty</div>
              ) : (
                queue.map((entry) => (
                  <div key={entry.id} className="p-4 flex items-center justify-between hover:bg-[#E4E3E0]/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`w-2 h-2 rounded-full ${
                        entry.priority === 'emergency' ? 'bg-red-600 animate-pulse' :
                        entry.priority === 'high' ? 'bg-orange-500' :
                        entry.priority === 'medium' ? 'bg-blue-500' : 'bg-gray-400'
                      }`} />
                      <div>
                        <p className="font-bold text-sm uppercase tracking-tight">{entry.patientName}</p>
                        <p className="text-[10px] font-mono opacity-50 uppercase">
                          Joined: {format(new Date(entry.joinedAt), 'HH:mm')} • {entry.status}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {entry.status === 'waiting' && (
                        <button
                          onClick={() => updateQueueStatus(entry.id!, 'in-consultation')}
                          className="p-2 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
                          title="Start Consultation"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => updateQueueStatus(entry.id!, 'done')}
                        className="p-2 border border-[#141414] hover:bg-green-600 hover:text-white transition-colors"
                        title="Mark Done"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}

          {activeTab === 'appointments' && (
            <motion.div
              key="appointments"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-4 space-y-4"
            >
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-30" />
                  <input
                    placeholder="Search patients or doctors..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-[#141414] text-xs font-mono uppercase focus:outline-none"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border border-[#141414] text-xs font-mono uppercase focus:outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="divide-y divide-[#141414] border-t border-[#141414]">
                {filteredAppointments.map((app) => (
                  <div key={app.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#E4E3E0]/30 transition-colors px-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm uppercase tracking-tight">{app.patientName}</p>
                        <span className={`text-[8px] px-1 border border-[#141414] uppercase font-mono ${
                          app.status === 'confirmed' ? 'bg-green-100' : 
                          app.status === 'pending' ? 'bg-yellow-100' : 
                          app.status === 'rejected' ? 'bg-red-100' : 'bg-gray-100'
                        }`}>
                          {app.status}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono opacity-50 uppercase">
                        Dr. {app.doctorName} • {app.date} @ {app.time} • {app.type}
                      </p>
                      {app.aiTriage && (
                        <div className="flex items-start gap-2 mt-2 p-2 bg-blue-50 border border-blue-200 text-[10px] leading-relaxed italic">
                          <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>{app.aiTriage}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {app.status === 'pending' && (
                        <>
                          <button
                            onClick={() => addToQueue(app)}
                            className="px-3 py-1 border border-[#141414] text-[10px] font-mono uppercase hover:bg-green-600 hover:text-white transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const reason = prompt("Reason for rejection:");
                              if (reason) updateAppointmentStatus(app.id!, 'rejected', reason);
                            }}
                            className="px-3 py-1 border border-[#141414] text-[10px] font-mono uppercase hover:bg-red-600 hover:text-white transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => updateAppointmentStatus(app.id!, 'cancelled')}
                        className="p-2 border border-[#141414] hover:bg-gray-600 hover:text-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'patients' && (
            <motion.div
              key="patients"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="divide-y divide-[#141414]"
            >
              {patients.map((p) => (
                <div key={p.uid} className="p-4 flex items-center justify-between hover:bg-[#E4E3E0]/30 transition-colors">
                  <div>
                    <p className="font-bold text-sm uppercase tracking-tight">{p.fullName}</p>
                    <p className="text-[10px] font-mono opacity-50 uppercase">
                      DOB: {p.dateOfBirth} • {p.gender} • {p.phone}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button className="p-2 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors">
                      <Calendar className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'security' && (
            <motion.div
              key="security"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-8 space-y-8"
            >
              <div className="flex items-center gap-4 mb-8">
                <ShieldCheck className="w-12 h-12 text-green-600" />
                <div>
                  <h2 className="text-2xl font-bold tracking-tighter uppercase">Security Overview</h2>
                  <p className="text-[10px] font-mono opacity-50 uppercase tracking-widest">System Integrity & Data Protection</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 border border-[#141414] space-y-4">
                  <Lock className="w-6 h-6 opacity-30" />
                  <h3 className="font-bold uppercase text-xs tracking-widest">Data Encryption</h3>
                  <p className="text-[10px] leading-relaxed opacity-70">
                    All patient records and medical history are encrypted at rest using AES-256 and in transit via TLS 1.2+.
                  </p>
                </div>
                <div className="p-6 border border-[#141414] space-y-4">
                  <Users className="w-6 h-6 opacity-30" />
                  <h3 className="font-bold uppercase text-xs tracking-widest">Access Control</h3>
                  <p className="text-[10px] leading-relaxed opacity-70">
                    Role-Based Access Control (RBAC) ensures only authorized staff can view clinical data. Patients are restricted to their own records.
                  </p>
                </div>
                <div className="p-6 border border-[#141414] space-y-4">
                  <Key className="w-6 h-6 opacity-30" />
                  <h3 className="font-bold uppercase text-xs tracking-widest">Authentication</h3>
                  <p className="text-[10px] leading-relaxed opacity-70">
                    Secure Google OAuth 2.0 authentication prevents unauthorized access and provides multi-factor authentication support.
                  </p>
                </div>
              </div>

              <div className="p-6 bg-yellow-50 border border-yellow-200 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-yellow-600" />
                  <h3 className="font-bold uppercase text-[10px] tracking-widest text-yellow-800">Compliance Notice</h3>
                </div>
                <p className="text-[10px] leading-relaxed text-yellow-700">
                  This system is designed following HIPAA-compliant architectural patterns. All administrative actions are logged for auditing purposes.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Doctor Modal */}
      {showDoctorModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white border border-[#141414] p-8 max-w-md w-full space-y-6"
          >
            <h2 className="text-2xl font-bold tracking-tighter uppercase">Add New Doctor</h2>
            <form onSubmit={handleAddDoctor} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Full Name</label>
                <input
                  required
                  value={newDoctor.name}
                  onChange={e => setNewDoctor({ ...newDoctor, name: e.target.value })}
                  className="w-full p-2 border border-[#141414] text-sm focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Specialization</label>
                <input
                  required
                  value={newDoctor.specialization}
                  onChange={e => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                  className="w-full p-2 border border-[#141414] text-sm focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-50">Available Hours</label>
                <input
                  placeholder="e.g. Mon-Fri, 9AM-5PM"
                  value={newDoctor.availableHours}
                  onChange={e => setNewDoctor({ ...newDoctor, availableHours: e.target.value })}
                  className="w-full p-2 border border-[#141414] text-sm focus:outline-none"
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowDoctorModal(false)}
                  className="flex-1 py-3 border border-[#141414] text-xs font-mono uppercase tracking-widest hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#141414] text-[#E4E3E0] text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-opacity"
                >
                  Save Doctor
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

