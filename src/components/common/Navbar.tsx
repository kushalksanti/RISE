import React, { useState } from 'react';
import {
  GraduationCap,
  Menu,
  X,
  Bell,
  LogOut,
  Database,
  Layers,
  MessageSquare
} from 'lucide-react';
import { db, getAllChatThreadsForAdmin, getThreadsForUser } from '../../lib/supabase';
import { Profile, StudentProfile, AlumniProfile } from '../../types/database';
import { NotificationDropdown } from './NotificationDropdown';
import { UserAvatar } from './UserAvatar';

interface NavbarProps {
  currentUser?: {
    profile: Profile | null;
    studentProfile: StudentProfile | null;
    alumniProfile: AlumniProfile | null;
  } | null;
  activeTab: 'home' | 'student-dashboard' | 'alumni-dashboard' | 'admin-dashboard' | 'about' | 'how-it-works' | 'mentors' | 'contact';
  setActiveTab: (tab: any, connectionId?: string) => void;
  openLoginModal: (defaultRole?: 'student' | 'alumni' | 'admin') => void;
  openStudentRegister: () => void;
  openAlumniRegister: () => void;
  openFacultyRegister?: () => void;
  openSupabaseSettings: () => void;
  onOpenMessages?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  openLoginModal,
  openStudentRegister,
  openAlumniRegister,
  openFacultyRegister,
  openSupabaseSettings,
  onOpenMessages,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [registerMenuOpen, setRegisterMenuOpen] = useState(false);

  const safeUser = currentUser ?? {
    profile: null,
    studentProfile: null,
    alumniProfile: null,
  };
  const { profile } = safeUser;

  const rawNotifications =
    profile?.id && typeof (db as any).getNotifications === 'function'
      ? (db as any).getNotifications(profile.id)
      : [];
  const notifications: any[] = Array.isArray(rawNotifications) ? rawNotifications : [];
  const unreadCount = notifications.filter((n) => !n.is_read && !n.read).length;

  const unreadMsgCount = profile?.id
    ? profile.role === 'admin' || profile.role === 'faculty'
      ? getAllChatThreadsForAdmin().directThreads.reduce((s, t) => s + t.unreadCount, 0)
      : getThreadsForUser(profile.id, profile.role).reduce((s, t) => s + t.unreadCount, 0)
    : 0;

  const handleLogout = () => {
    if (typeof (db as any).setCurrentUserId === 'function') {
      (db as any).setCurrentUserId(null);
    } else if (typeof db.logout === 'function') {
      db.logout();
    }
    setUserDropdownOpen(false);
    setActiveTab('home');
  };

  const getDashboardTarget = () => {
    if (!profile) return 'home';
    if (profile.role === 'student') return 'student-dashboard';
    if (profile.role === 'alumni') return 'alumni-dashboard';
    if (profile.role === 'admin' || profile.role === 'faculty') return 'admin-dashboard';
    return 'home';
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 transition-all shadow-xs">
      {/* BEC Department Top Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-1.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-blue-400">BEC Bagalkote</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-300">Department of Information Science & Engineering</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span className="hidden sm:inline">Complements BECAA & Namma BEC</span>
            <button
              onClick={openSupabaseSettings}
              className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Database Config</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-2xl font-black tracking-tight text-blue-900">RISE</span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 rounded">
                  ISE
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 tracking-wide">
                Connect • Learn • Grow
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            <button
              onClick={() => setActiveTab('home')}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'home'
                  ? 'text-blue-600 bg-blue-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'about'
                  ? 'text-blue-600 bg-blue-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              About
            </button>
            <button
              onClick={() => setActiveTab('how-it-works')}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'how-it-works'
                  ? 'text-blue-600 bg-blue-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              How It Works
            </button>
            <button
              onClick={() => setActiveTab('mentors')}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'mentors'
                  ? 'text-blue-600 bg-blue-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              Mentors
            </button>
            <button
              onClick={() => setActiveTab('contact')}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'contact'
                  ? 'text-blue-600 bg-blue-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              Contact
            </button>

            {/* Direct Messages & Dashboard Links */}
            <button
              onClick={() => {
                if (onOpenMessages) onOpenMessages();
                else if (profile) setActiveTab(getDashboardTarget());
                else openLoginModal('student');
              }}
              className="px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5 text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Messages</span>
              {unreadMsgCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-500 text-white">
                  {unreadMsgCount}
                </span>
              )}
            </button>

            {profile && (
              <button
                onClick={() => setActiveTab(getDashboardTarget())}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                  activeTab.includes('dashboard')
                    ? 'text-indigo-700 bg-indigo-50 font-semibold'
                    : 'text-indigo-600 hover:bg-indigo-50/60'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>My Dashboard</span>
              </button>
            )}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            {profile ? (
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Notifications Bell */}
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors relative"
                    title="In-App Notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Dropdown Menu */}
                  {showNotifications && (
                    <NotificationDropdown
                      notifications={notifications}
                      onClose={() => setShowNotifications(false)}
                      currentUserId={profile.id}
                      onNavigate={(tab, connectionId) => {
                        setShowNotifications(false);
                        setActiveTab(tab, connectionId);
                      }}
                    />
                  )}
                </div>

                {/* Role Pill */}
                <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-800 leading-tight">
                      {profile.full_name}
                    </div>
                    <div className="text-[10px] capitalize font-medium text-blue-600">
                      {profile.role === 'admin' ? 'Faculty Admin' : profile.role}
                    </div>
                  </div>

                  <div className="relative">
                    <button
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                      className="rounded-full ring-2 ring-blue-500/20 hover:opacity-90 transition p-0.5"
                    >
                      <UserAvatar profile={profile} size="sm" role={profile.role} />
                    </button>

                    {userDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50 animate-in fade-in zoom-in-95">
                        <div className="px-4 py-2 border-b border-slate-100">
                          <p className="text-xs font-medium text-slate-500">Signed in as</p>
                          <p className="text-sm font-semibold text-slate-800 truncate">{profile.email}</p>
                        </div>
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            setActiveTab(getDashboardTarget());
                          }}
                          className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Layers className="w-4 h-4 text-blue-600" />
                          Dashboard
                        </button>
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  onClick={() => openLoginModal()}
                  className="px-3.5 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  Log In
                </button>
                <div
                  className="relative"
                  onMouseEnter={() => setRegisterMenuOpen(true)}
                  onMouseLeave={() => setRegisterMenuOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setRegisterMenuOpen((v) => !v)}
                    className="px-4 py-1.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm shadow-blue-500/25 transition-all flex items-center gap-1"
                  >
                    <span>Register</span>
                  </button>
                  {registerMenuOpen && (
                    <div className="absolute right-0 mt-1 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                      <button
                        type="button"
                        onClick={() => {
                          setRegisterMenuOpen(false);
                          openStudentRegister();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex flex-col"
                      >
                        <span className="font-semibold">1. Student Registration</span>
                        <span className="text-[10px] text-slate-400">BEC ISE Students (?register=student)</span>
                      </button>
                      <div className="h-px bg-slate-100 my-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setRegisterMenuOpen(false);
                          openAlumniRegister();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex flex-col"
                      >
                        <span className="font-semibold">2. Alumni Registration</span>
                        <span className="text-[10px] text-slate-400">Real ISE Alumni (?register=alumni)</span>
                      </button>
                      <div className="h-px bg-slate-100 my-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setRegisterMenuOpen(false);
                          if (openFacultyRegister) openFacultyRegister();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-purple-50 hover:text-purple-700 flex flex-col"
                      >
                        <span className="font-semibold">3. Faculty / Admin Registration</span>
                        <span className="text-[10px] text-slate-400">ISE Coordinators (?register=faculty)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-6 space-y-2">
          <button
            onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Home
          </button>
          <button
            onClick={() => { setActiveTab('about'); setMobileMenuOpen(false); }}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            About RISE
          </button>
          <button
            onClick={() => { setActiveTab('how-it-works'); setMobileMenuOpen(false); }}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            How It Works
          </button>
          <button
            onClick={() => { setActiveTab('mentors'); setMobileMenuOpen(false); }}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Explore Mentors
          </button>
          <button
            onClick={() => { setActiveTab('contact'); setMobileMenuOpen(false); }}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Contact Department
          </button>

          {profile && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (onOpenMessages) onOpenMessages();
                else setActiveTab(getDashboardTarget());
              }}
              className="block w-full text-left px-3 py-2 rounded-md text-base font-semibold text-indigo-700 bg-indigo-50/70"
            >
              Messages &amp; Calls {unreadMsgCount > 0 ? `(${unreadMsgCount})` : ''}
            </button>
          )}

          {profile ? (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <button
                onClick={() => {
                  setActiveTab(getDashboardTarget());
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2 rounded-md text-base font-semibold text-blue-600 bg-blue-50"
              >
                Go to Dashboard ({profile.role})
              </button>
              <button
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <button
                onClick={() => { openLoginModal(); setMobileMenuOpen(false); }}
                className="block w-full text-center px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 rounded-lg"
              >
                Log In
              </button>
              <button
                onClick={() => { openStudentRegister(); setMobileMenuOpen(false); }}
                className="block w-full text-center px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg"
              >
                Student Registration
              </button>
              <button
                onClick={() => { openAlumniRegister(); setMobileMenuOpen(false); }}
                className="block w-full text-center px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg"
              >
                Alumni Registration
              </button>
              <button
                onClick={() => {
                  if (openFacultyRegister) openFacultyRegister();
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-center px-4 py-2 text-sm font-semibold text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition"
              >
                Faculty Registration
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};