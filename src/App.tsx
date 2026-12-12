import React, { useState, useEffect, useCallback } from 'react';
import { db } from './lib/supabase';
import { UserRole, Profile, AlumniProfile } from './types/database';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { SupabaseSettingsModal } from './components/common/SupabaseSettingsModal';
import { LandingPage } from './components/landing/LandingPage';
import { MentorsExplorerPage } from './components/landing/MentorsExplorerPage';
import { AboutSection } from './components/landing/AboutSection';
import { ObjectivesSection } from './components/landing/ObjectivesSection';
import { HowItWorks } from './components/landing/HowItWorks';
import { BenefitsSection } from './components/landing/BenefitsSection';
import { DepartmentEcosystem } from './components/landing/DepartmentEcosystem';
import { ContactSection } from './components/landing/ContactSection';
import { StudentDashboard } from './components/student/StudentDashboard';
import { AlumniDashboard } from './components/alumni/AlumniDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LoginModal } from './components/auth/LoginModal';
import { StudentRegisterModal } from './components/auth/StudentRegisterModal';
import { AlumniRegisterModal } from './components/auth/AlumniRegisterModal';
import { FacultyRegisterModal } from './components/auth/FacultyRegisterModal';
import { RequestMentorshipModal } from './components/student/RequestMentorshipModal';
import {
  ActiveCallSession,
  GlobalIncomingCallOverlay,
  VideoCallStudio,
} from './components/messaging/VideoCallStudio';
import { NotificationItem } from './types/database';
import { ShieldAlert, X, Bell, MessageSquare } from 'lucide-react';

export type AppRoute =
  | 'home'
  | 'about'
  | 'how-it-works'
  | 'mentors'
  | 'contact'
  | 'student-dashboard'
  | 'alumni-dashboard'
  | 'admin-dashboard';

export const App: React.FC = () => {
  const [, setDbVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = db.subscribe(() => {
      setDbVersion((v) => v + 1);
    });
    return unsubscribe;
  }, []);

  const currentUser = db.getCurrentUser();
  const activeProfile: Profile | null = currentUser?.profile ?? null;

  const parseHashRoute = (): AppRoute => {
    const hash = window.location.hash.replace('#/', '').replace('#', '').trim();
    const validRoutes: AppRoute[] = [
      'home',
      'about',
      'how-it-works',
      'mentors',
      'contact',
      'student-dashboard',
      'alumni-dashboard',
      'admin-dashboard',
    ];
    if (validRoutes.includes(hash as AppRoute)) {
      return hash as AppRoute;
    }
    return 'home';
  };

  const [activeTab, setActiveTab] = useState<AppRoute>(parseHashRoute);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);

  // Modals & standalone form state
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginDefaultRole, setLoginDefaultRole] = useState<UserRole>('student');
  const [studentRegisterOpen, setStudentRegisterOpen] = useState(false);
  const [alumniRegisterOpen, setAlumniRegisterOpen] = useState(false);
  const [facultyRegisterOpen, setFacultyRegisterOpen] = useState(false);
  const [standaloneRegisterRole, setStandaloneRegisterRole] = useState<
    'student' | 'alumni' | 'faculty' | null
  >(null);
  const [supabaseSettingsOpen, setSupabaseSettingsOpen] = useState(false);

  const [requestedMentor, setRequestedMentor] = useState<(AlumniProfile & { profile: Profile }) | null>(null);

  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [focusedChatConnectionId, setFocusedChatConnectionId] = useState<string | null>(null);
  const [openMessagesSignal, setOpenMessagesSignal] = useState(0);
  const [toastNotification, setToastNotification] = useState<NotificationItem | null>(null);
  const seenNotifIdsRef = React.useRef<Set<string>>(new Set());
  const lastUserIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (!activeProfile) {
      seenNotifIdsRef.current = new Set();
      lastUserIdRef.current = null;
      setToastNotification(null);
      return;
    }

    const list = db.getNotifications(activeProfile.id, activeProfile.role);
    if (lastUserIdRef.current !== activeProfile.id) {
      lastUserIdRef.current = activeProfile.id;
      seenNotifIdsRef.current = new Set(list.map((n) => n.id));
      return;
    }

    const newlyArrived = list.find(
      (n) =>
        !n.is_read &&
        (n.type === 'message' || n.type === 'call') &&
        !seenNotifIdsRef.current.has(n.id)
    );
    list.forEach((n) => seenNotifIdsRef.current.add(n.id));

    if (newlyArrived) {
      setToastNotification(newlyArrived);
      const timer = window.setTimeout(() => {
        setToastNotification((curr) => (curr?.id === newlyArrived.id ? null : curr));
      }, 7000);
      return () => clearTimeout(timer);
    }
  });

  // Direct stakeholder registration link support (?register=student|alumni|faculty or #/register/student|alumni|faculty)
  useEffect(() => {
    const syncRegistrationFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const queryRole = params.get('register');
      const hash = window.location.hash.replace('#/', '').replace('#', '').trim().toLowerCase();
      const resolvedRole =
        queryRole ||
        (hash === 'register/student'
          ? 'student'
          : hash === 'register/alumni'
          ? 'alumni'
          : hash === 'register/faculty'
          ? 'faculty'
          : null);

      if (resolvedRole === 'student' || resolvedRole === 'alumni' || resolvedRole === 'faculty') {
        setStandaloneRegisterRole(resolvedRole);
        setStudentRegisterOpen(resolvedRole === 'student');
        setAlumniRegisterOpen(resolvedRole === 'alumni');
        setFacultyRegisterOpen(resolvedRole === 'faculty');
      }
    };

    syncRegistrationFromUrl();
    window.addEventListener('hashchange', syncRegistrationFromUrl);
    return () => window.removeEventListener('hashchange', syncRegistrationFromUrl);
  }, []);

  const navigateWithGuard = useCallback((targetRoute: AppRoute, replaceUrl: boolean = false) => {
    const session = db.getCurrentUser();
    const profile = session?.profile ?? null;
    const role = profile?.role;

    if (targetRoute === 'student-dashboard') {
      if (!profile) {
        setSecurityNotice('Authentication Required: Please log in with a BEC ISE Student account to view the Student Portal.');
        setLoginDefaultRole('student');
        setLoginModalOpen(true);
        setActiveTab('home');
        window.location.hash = '#/home';
        return;
      }
      if (role !== 'student') {
        const redirectRoute: AppRoute =
          role === 'admin' || role === 'faculty' ? 'admin-dashboard' : 'alumni-dashboard';
        setSecurityNotice(
          `RBAC Access Denied: You are signed in as a ${
            role === 'admin' || role === 'faculty' ? 'Faculty Admin' : 'Alumni'
          }. You cannot access Student-only dashboards.`
        );
        setActiveTab(redirectRoute);
        window.location.hash = `#/${redirectRoute}`;
        return;
      }
    }

    if (targetRoute === 'alumni-dashboard') {
      if (!profile) {
        setSecurityNotice('Authentication Required: Please log in with a registered BEC ISE Alumni account to access this portal.');
        setLoginDefaultRole('alumni');
        setLoginModalOpen(true);
        setActiveTab('home');
        window.location.hash = '#/home';
        return;
      }
      if (role !== 'alumni') {
        const redirectRoute: AppRoute =
          role === 'admin' || role === 'faculty' ? 'admin-dashboard' : 'student-dashboard';
        setSecurityNotice(
          `RBAC Access Denied: You are signed in as a ${
            role === 'student' ? 'Student' : 'Faculty Admin'
          }. You cannot access Alumni mentorship portals.`
        );
        setActiveTab(redirectRoute);
        window.location.hash = `#/${redirectRoute}`;
        return;
      }
    }

    if (targetRoute === 'admin-dashboard') {
      if (!profile) {
        setSecurityNotice('Security Alert: Authorized BEC ISE faculty credentials required to view administrative governance.');
        setLoginDefaultRole('admin');
        setLoginModalOpen(true);
        setActiveTab('home');
        window.location.hash = '#/home';
        return;
      }
      if (role !== 'admin' && role !== 'faculty') {
        const redirectRoute: AppRoute = role === 'alumni' ? 'alumni-dashboard' : 'student-dashboard';
        setSecurityNotice(
          `RBAC Access Denied: You are signed in as a ${role}. Only authorized Department Faculty and Administrators can access governance controls.`
        );
        setActiveTab(redirectRoute);
        window.location.hash = `#/${redirectRoute}`;
        return;
      }
    }

    setSecurityNotice(null);
    setActiveTab(targetRoute);
    const targetHash = `#/${targetRoute}`;
    if (window.location.hash !== targetHash) {
      if (replaceUrl) {
        window.history.replaceState(null, '', targetHash);
      } else {
        window.location.hash = targetHash;
      }
    }
  }, []);

  const authReady = db.isAuthReady();

  useEffect(() => {
    const handleHashChange = () => {
      const targetRoute = parseHashRoute();
      navigateWithGuard(targetRoute);
    };

    window.addEventListener('hashchange', handleHashChange);
    if (authReady) {
      navigateWithGuard(parseHashRoute(), true);
    }

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [navigateWithGuard, authReady]);

  const handleOpenLogin = (role: UserRole = 'student') => {
    setLoginDefaultRole(role);
    setLoginModalOpen(true);
  };

  const handleLoginSuccess = (role: UserRole) => {
    setSecurityNotice(null);
    if (role === 'student') navigateWithGuard('student-dashboard');
    else if (role === 'alumni') navigateWithGuard('alumni-dashboard');
    else if (role === 'admin' || role === 'faculty') navigateWithGuard('admin-dashboard');
  };

  const handleMentorConnect = (mentor: AlumniProfile & { profile: Profile }) => {
    if (!activeProfile) {
      handleOpenLogin('student');
      return;
    }
    if (activeProfile.role !== 'student') {
      setSecurityNotice('RBAC Policy: Only verified BEC ISE Students can send mentorship requests to alumni.');
      return;
    }
    setRequestedMentor(mentor);
  };

  // Standalone Google Form-like mode for ?register=student|alumni|faculty
  if (standaloneRegisterRole) {
    const formOpen =
      (standaloneRegisterRole === 'student' && studentRegisterOpen) ||
      (standaloneRegisterRole === 'alumni' && alumniRegisterOpen) ||
      (standaloneRegisterRole === 'faculty' && facultyRegisterOpen);

    const targetDashboard: AppRoute =
      standaloneRegisterRole === 'student'
        ? 'student-dashboard'
        : standaloneRegisterRole === 'alumni'
        ? 'alumni-dashboard'
        : 'admin-dashboard';

    const completeStandaloneRegistration = () => {
      setStudentRegisterOpen(false);
      setAlumniRegisterOpen(false);
      setFacultyRegisterOpen(false);
      setStandaloneRegisterRole(null);
      window.history.replaceState(null, '', `${window.location.pathname}#/${targetDashboard}`);
      navigateWithGuard(targetDashboard, true);
    };

    const exitStandaloneRegistration = () => {
      setStudentRegisterOpen(false);
      setAlumniRegisterOpen(false);
      setFacultyRegisterOpen(false);
      setStandaloneRegisterRole(null);
      window.history.replaceState(null, '', `${window.location.pathname}#/home`);
      setActiveTab('home');
    };

    return (
      <div className="min-h-screen bg-slate-100 text-slate-900 font-sans">
        {formOpen ? (
          <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-2xl">
              <StudentRegisterModal
                isOpen={standaloneRegisterRole === 'student'}
                onClose={exitStandaloneRegistration}
                onSuccess={completeStandaloneRegistration}
                onSwitchToLogin={() => {
                  setStudentRegisterOpen(false);
                  setStandaloneRegisterRole(null);
                  handleOpenLogin('student');
                }}
              />
              <AlumniRegisterModal
                isOpen={standaloneRegisterRole === 'alumni'}
                onClose={exitStandaloneRegistration}
                onSuccess={completeStandaloneRegistration}
                onSwitchToLogin={() => {
                  setAlumniRegisterOpen(false);
                  setStandaloneRegisterRole(null);
                  handleOpenLogin('alumni');
                }}
              />
              <FacultyRegisterModal
                isOpen={standaloneRegisterRole === 'faculty'}
                onClose={exitStandaloneRegistration}
                onSuccess={completeStandaloneRegistration}
                onSwitchToLogin={() => {
                  setFacultyRegisterOpen(false);
                  setStandaloneRegisterRole(null);
                  handleOpenLogin('admin');
                }}
              />
            </div>
          </div>
        ) : (
          <div className="min-h-screen flex flex-col">
            <main className="flex-1">
              {targetDashboard === 'student-dashboard' &&
                activeProfile &&
                activeProfile.role === 'student' &&
                currentUser?.studentProfile && (
                  <StudentDashboard
                    currentUser={{
                      profile: activeProfile,
                      studentProfile: currentUser.studentProfile,
                    }}
                    initialChatConnectionId={focusedChatConnectionId}
                    openMessagesSignal={openMessagesSignal}
                    onConsumeChatFocus={() => setFocusedChatConnectionId(null)}
                    onStartCall={(session) => setActiveCall(session)}
                  />
                )}
              {targetDashboard === 'alumni-dashboard' &&
                activeProfile &&
                activeProfile.role === 'alumni' &&
                currentUser?.alumniProfile && (
                  <AlumniDashboard
                    currentUser={{
                      profile: activeProfile,
                      alumniProfile: currentUser.alumniProfile,
                    }}
                    initialChatConnectionId={focusedChatConnectionId}
                    openMessagesSignal={openMessagesSignal}
                    onConsumeChatFocus={() => setFocusedChatConnectionId(null)}
                    onStartCall={(session) => setActiveCall(session)}
                  />
                )}
              {targetDashboard === 'admin-dashboard' &&
                activeProfile &&
                (activeProfile.role === 'admin' || activeProfile.role === 'faculty') && (
                  <AdminDashboard
                    initialChatConnectionId={focusedChatConnectionId}
                    openMessagesSignal={openMessagesSignal}
                    onConsumeChatFocus={() => setFocusedChatConnectionId(null)}
                    onStartCall={(session) => setActiveCall(session)}
                  />
                )}
            </main>
            <GlobalIncomingCallOverlay
              currentUser={
                activeProfile
                  ? { id: activeProfile.id, name: activeProfile.full_name, role: activeProfile.role }
                  : null
              }
              hasActiveCall={Boolean(activeCall)}
              onAcceptCall={(session) => setActiveCall(session)}
            />
            <VideoCallStudio session={activeCall} onClose={() => setActiveCall(null)} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-blue-600 selection:text-white">
      {securityNotice && (
        <div className="bg-red-600 text-white px-4 py-2.5 shadow-md sticky top-0 z-50 text-xs font-semibold flex items-center justify-between animate-in slide-in-from-top">
          <div className="max-w-7xl mx-auto flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-200" />
            <span>{securityNotice}</span>
          </div>
          <button
            onClick={() => setSecurityNotice(null)}
            className="p-1 hover:bg-red-700 rounded-md transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={(tab, connectionId) => {
          if (connectionId) {
            setFocusedChatConnectionId(connectionId);
          }
          navigateWithGuard(tab as AppRoute);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        openLoginModal={handleOpenLogin}
        openStudentRegister={() => setStudentRegisterOpen(true)}
        openAlumniRegister={() => setAlumniRegisterOpen(true)}
        openFacultyRegister={() => setFacultyRegisterOpen(true)}
        openSupabaseSettings={() => setSupabaseSettingsOpen(true)}
        onOpenMessages={() => {
          if (!activeProfile) {
            handleOpenLogin('student');
            return;
          }
          setOpenMessagesSignal((v) => v + 1);
          const target: AppRoute =
            activeProfile.role === 'student'
              ? 'student-dashboard'
              : activeProfile.role === 'alumni'
              ? 'alumni-dashboard'
              : 'admin-dashboard';
          navigateWithGuard(target);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <LandingPage
            onExploreMentors={() => {
              navigateWithGuard('mentors');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGetStarted={() => {
              if (activeProfile) {
                if (activeProfile.role === 'student') navigateWithGuard('student-dashboard');
                else if (activeProfile.role === 'alumni') navigateWithGuard('alumni-dashboard');
                else if (activeProfile.role === 'admin' || activeProfile.role === 'faculty') {
                  navigateWithGuard('admin-dashboard');
                }
              } else {
                setStudentRegisterOpen(true);
              }
            }}
            onSelectMentor={(mentor) => handleMentorConnect(mentor)}
            onOpenStudentRegister={() => setStudentRegisterOpen(true)}
            onOpenAlumniRegister={() => setAlumniRegisterOpen(true)}
            onOpenFacultyRegister={() => setFacultyRegisterOpen(true)}
          />
        )}

        {activeTab === 'about' && (
          <div className="py-8">
            <AboutSection />
            <ObjectivesSection />
            <DepartmentEcosystem />
          </div>
        )}

        {activeTab === 'how-it-works' && (
          <div className="py-8">
            <HowItWorks />
            <BenefitsSection />
          </div>
        )}

        {activeTab === 'mentors' && (
          <MentorsExplorerPage
            onConnectRequest={(mentor) => handleMentorConnect(mentor)}
          />
        )}

        {activeTab === 'contact' && (
          <div className="py-8">
            <ContactSection />
          </div>
        )}

        {activeTab === 'student-dashboard' && (
          activeProfile && activeProfile.role === 'student' && currentUser?.studentProfile ? (
            <StudentDashboard
              currentUser={{
                profile: activeProfile,
                studentProfile: currentUser.studentProfile,
              }}
              initialChatConnectionId={focusedChatConnectionId}
              openMessagesSignal={openMessagesSignal}
              onConsumeChatFocus={() => setFocusedChatConnectionId(null)}
              onStartCall={(session) => setActiveCall(session)}
            />
          ) : (
            <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Student Sign In Required</h3>
              <p className="text-xs text-slate-500">
                You need to be logged into an active BEC ISE student account to access this dashboard.
              </p>
              <button
                onClick={() => handleOpenLogin('student')}
                className="w-full py-2.5 px-4 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition"
              >
                Log In as Student
              </button>
            </div>
          )
        )}

        {activeTab === 'alumni-dashboard' && (
          activeProfile && activeProfile.role === 'alumni' && currentUser?.alumniProfile ? (
            <AlumniDashboard
              currentUser={{
                profile: activeProfile,
                alumniProfile: currentUser.alumniProfile,
              }}
              initialChatConnectionId={focusedChatConnectionId}
              openMessagesSignal={openMessagesSignal}
              onConsumeChatFocus={() => setFocusedChatConnectionId(null)}
              onStartCall={(session) => setActiveCall(session)}
            />
          ) : (
            <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Alumni Sign In Required</h3>
              <p className="text-xs text-slate-500">
                You need to be logged into a registered BEC ISE alumni account to access this dashboard.
              </p>
              <button
                onClick={() => handleOpenLogin('alumni')}
                className="w-full py-2.5 px-4 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition"
              >
                Log In as Alumni
              </button>
            </div>
          )
        )}

        {activeTab === 'admin-dashboard' && (
          activeProfile && (activeProfile.role === 'admin' || activeProfile.role === 'faculty') ? (
            <AdminDashboard
              initialChatConnectionId={focusedChatConnectionId}
              openMessagesSignal={openMessagesSignal}
              onConsumeChatFocus={() => setFocusedChatConnectionId(null)}
              onStartCall={(session) => setActiveCall(session)}
            />
          ) : (
            <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Faculty Admin Access Only</h3>
              <p className="text-xs text-slate-500">
                Authorized ISE department faculty credentials required to view the administrative governance portal.
              </p>
              <button
                onClick={() => handleOpenLogin('admin')}
                className="w-full py-2.5 px-4 bg-purple-600 text-white rounded-xl text-xs font-semibold hover:bg-purple-700 transition"
              >
                Sign In as Faculty Admin
              </button>
            </div>
          )
        )}
      </main>

      <Footer
        onNavigate={(tab) => {
          navigateWithGuard(tab as AppRoute);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        defaultRole={loginDefaultRole}
        onSuccess={handleLoginSuccess}
        onSwitchToStudentRegister={() => {
          setLoginModalOpen(false);
          setStudentRegisterOpen(true);
        }}
        onSwitchToAlumniRegister={() => {
          setLoginModalOpen(false);
          setAlumniRegisterOpen(true);
        }}
        onSwitchToFacultyRegister={() => {
          setLoginModalOpen(false);
          setFacultyRegisterOpen(true);
        }}
      />

      <StudentRegisterModal
        isOpen={studentRegisterOpen}
        onClose={() => setStudentRegisterOpen(false)}
        onSuccess={() => {
          navigateWithGuard('student-dashboard');
        }}
        onSwitchToLogin={() => {
          setStudentRegisterOpen(false);
          handleOpenLogin('student');
        }}
      />

      <AlumniRegisterModal
        isOpen={alumniRegisterOpen}
        onClose={() => setAlumniRegisterOpen(false)}
        onSuccess={() => {
          navigateWithGuard('alumni-dashboard');
        }}
        onSwitchToLogin={() => {
          setAlumniRegisterOpen(false);
          handleOpenLogin('alumni');
        }}
      />

      <FacultyRegisterModal
        isOpen={facultyRegisterOpen}
        onClose={() => setFacultyRegisterOpen(false)}
        onSuccess={() => {
          navigateWithGuard('admin-dashboard');
        }}
        onSwitchToLogin={() => {
          setFacultyRegisterOpen(false);
          handleOpenLogin('admin');
        }}
      />

      <SupabaseSettingsModal
        isOpen={supabaseSettingsOpen}
        onClose={() => setSupabaseSettingsOpen(false)}
      />

      {requestedMentor && activeProfile && activeProfile.role === 'student' && (
        <RequestMentorshipModal
          isOpen={true}
          mentor={requestedMentor}
          studentId={activeProfile.id}
          onClose={() => setRequestedMentor(null)}
          onSuccess={() => {
            navigateWithGuard('student-dashboard');
          }}
        />
      )}

      {toastNotification && activeProfile && (
        <div className="fixed bottom-5 left-5 z-[60] w-80 sm:w-96 rounded-2xl bg-slate-900 text-white border border-indigo-500/40 shadow-2xl p-4 animate-in slide-in-from-bottom">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-indigo-300 truncate">{toastNotification.title}</p>
              <p className="text-xs text-slate-200 line-clamp-2 mt-0.5">{toastNotification.message}</p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    db.markNotificationAsRead(toastNotification.id);
                    if (toastNotification.connection_id) {
                      setFocusedChatConnectionId(toastNotification.connection_id);
                    }
                    const dest: AppRoute =
                      activeProfile.role === 'student'
                        ? 'student-dashboard'
                        : activeProfile.role === 'alumni'
                        ? 'alumni-dashboard'
                        : 'admin-dashboard';
                    navigateWithGuard(dest);
                    setToastNotification(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1 text-[11px] font-bold text-white transition"
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>Open Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setToastNotification(null)}
                  className="rounded-lg px-2 py-1 text-[11px] text-slate-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <GlobalIncomingCallOverlay
        currentUser={
          activeProfile
            ? {
                id: activeProfile.id,
                name: activeProfile.full_name,
                role: activeProfile.role,
              }
            : null
        }
        hasActiveCall={Boolean(activeCall)}
        onAcceptCall={(session) => setActiveCall(session)}
      />

      <VideoCallStudio session={activeCall} onClose={() => setActiveCall(null)} />
    </div>
  );
};

export default App;