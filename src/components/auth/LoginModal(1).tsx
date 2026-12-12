import React, { useState } from 'react';
import { X, Lock, Mail, Shield, GraduationCap, Briefcase, AlertCircle, CheckCircle } from 'lucide-react';
import { db } from '../../lib/supabase';
import { UserRole } from '../../types/database';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: UserRole;
  onSuccess: (role: UserRole) => void;
  onSwitchToStudentRegister: () => void;
  onSwitchToAlumniRegister: () => void;
  onSwitchToFacultyRegister?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  defaultRole = 'student',
  onSuccess,
  onSwitchToStudentRegister,
  onSwitchToAlumniRegister,
  onSwitchToFacultyRegister,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setSelectedRole(defaultRole);
      setError('');
    }
  }, [isOpen, defaultRole]);

  if (!isOpen) return null;

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const res = db.loginUser(email.trim(), selectedRole);
      setLoading(false);

      if (res.success && res.user) {
        onSuccess(res.user.role);
        onClose();
      } else {
        setError(res.message);
      }
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-xs">
              <Lock className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Sign In to RISE</h3>
              <p className="text-xs text-blue-200">Department of ISE, BEC Bagalkote</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Tabs */}
        <div className="grid grid-cols-3 p-1.5 m-4 bg-slate-100 rounded-2xl text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => handleRoleChange('student')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              selectedRole === 'student'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Student</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('alumni')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              selectedRole === 'alumni'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Alumni</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('admin')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              selectedRole === 'admin'
                ? 'bg-white text-purple-700 shadow-xs'
                : 'hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Faculty / Admin</span>
          </button>
        </div>

        {/* Account Helper Note */}
        <div className="px-6">
          <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200/60 text-[11px] text-blue-900">
            Sign in with your registered{' '}
            <strong>
              {selectedRole === 'student'
                ? 'Student'
                : selectedRole === 'alumni'
                ? 'Alumni'
                : 'Faculty / Admin'}
            </strong>{' '}
            email, or use the registration link below if you are a new user.
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {selectedRole === 'student' ? 'Student Email / College Email' : selectedRole === 'alumni' ? 'Alumni Email' : 'Faculty Administrator Email'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                placeholder={selectedRole === 'student' ? 'usn@becbgk.edu' : 'name@company.com'}
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {loading ? 'Signing In...' : `Sign In as ${selectedRole === 'admin' ? 'Faculty Admin' : selectedRole}`}
          </button>

          {/* Registration link for all 3 stakeholders */}
          <div className="pt-2 text-center text-xs text-slate-500">
            Don't have an account yet?{' '}
            {selectedRole === 'student' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchToStudentRegister();
                }}
                className="font-semibold text-blue-600 hover:underline"
              >
                Register as Student
              </button>
            ) : selectedRole === 'alumni' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchToAlumniRegister();
                }}
                className="font-semibold text-emerald-600 hover:underline"
              >
                Register as Alumni
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onSwitchToFacultyRegister) onSwitchToFacultyRegister();
                }}
                className="font-semibold text-purple-600 hover:underline"
              >
                Register as Faculty
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
