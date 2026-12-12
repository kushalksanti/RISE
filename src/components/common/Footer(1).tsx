import React from 'react';
import { GraduationCap, Mail, MapPin, Phone, ExternalLink, ShieldCheck, Heart } from 'lucide-react';

interface FooterProps {
  onNavigate: (tab: any) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      {/* Ecosystem Clarification Banner */}
      <div className="bg-blue-950/60 border-b border-blue-900/50 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-blue-200/90 text-center md:text-left">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              <strong>BEC Alumni Ecosystem:</strong> RISE is a dedicated department-level mentorship initiative by the Department of Information Science & Engineering.
            </span>
          </div>
          <div className="text-slate-400 text-[11px]">
            Complements <strong>BECAA</strong> (Basaveshwar Engineering College Alumni Association) and the <strong>Namma BEC Alumni App</strong>.
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Platform Overview */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xl font-black text-white tracking-tight">RISE</span>
                <span className="text-xs block text-blue-400 font-medium">Connect • Learn • Grow</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Dedicated alumni mentorship platform for the Department of Information Science and Engineering (ISE), Basaveshwar Engineering College, Bagalkote. Connecting curious minds with proven experience.
            </p>
            <div className="text-xs text-slate-500">
              Department of ISE • Established 2000
            </div>
          </div>

          {/* Col 2: Navigation Links */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">
              Platform Navigation
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => onNavigate('home')}
                  className="hover:text-blue-400 transition"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('about')}
                  className="hover:text-blue-400 transition"
                >
                  About RISE & ISE
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('how-it-works')}
                  className="hover:text-blue-400 transition"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('mentors')}
                  className="hover:text-blue-400 transition"
                >
                  Verified Alumni Mentors
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('contact')}
                  className="hover:text-blue-400 transition"
                >
                  Contact & Support
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: BEC Institutional Initiatives */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">
              BEC Alumni Initiatives
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>BECAA (Alumni Association)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>Namma BEC Alumni Mobile App</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>Department Mentorship Cell (RISE)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>BEC Training & Placement Cell</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Institutional Contact */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">
              Department Contact
            </h4>
            <div className="space-y-3 text-xs text-slate-400">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Department of Information Science and Engineering<br />
                  Basaveshwar Engineering College (Autonomous)<br />
                  S. Nijalingappa Vidyanagar, Bagalkote – 587102<br />
                  Karnataka, India
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <span>ise_hod@becbgk.edu / rise@becbgk.edu</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <span>+91 8354 234060 / Ext. ISE Dept</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} RISE – Department of ISE, Basaveshwar Engineering College, Bagalkote. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Empowering students with structured alumni guidance
          </p>
        </div>
      </div>
    </footer>
  );
};
