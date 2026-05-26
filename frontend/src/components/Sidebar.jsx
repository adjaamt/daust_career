import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  User, Briefcase, FileText, PlusCircle, CheckSquare, 
  Users, BarChart2, ShieldCheck, LogOut, Award, Layers
} from 'lucide-react';

const Sidebar = ({ user, onLogout }) => {
  const navigate = useNavigate();
  if (!user) return null;

  const getLinks = () => {
    switch (user.role) {
      case 'STUDENT':
        return [
          { to: '/student/profile', label: 'My Profile', icon: User },
          { to: '/student/apply', label: 'Browse Jobs', icon: Briefcase },
          { to: '/student/logs', label: 'Weekly Logs', icon: FileText }
        ];
      case 'ORG_REP':
        return [
          { to: '/org/profile', label: 'Workspace Settings', icon: User },
          { to: '/org/jobs', label: 'Post Opportunity', icon: PlusCircle },
          { to: '/org/handshakes', label: 'Match Handshakes', icon: Layers },
          { to: '/org/interns', label: 'Manage Interns', icon: Users }
        ];
      case 'PROF_SUPERVISOR':
        return [
          { to: '/supervisor/verify', label: 'Verify Weekly Logs', icon: CheckSquare },
          { to: '/supervisor/evaluate', label: 'Final Evaluation', icon: Award }
        ];
      case 'ACAD_SUPERVISOR':
        return [
          { to: '/professor/acknowledge', label: 'Acknowledge Logs', icon: ShieldCheck },
          { to: '/professor/close', label: 'Close Placements', icon: ShieldCheck }
        ];
      case 'CAREER_STAFF':
        return [
          { to: '/admin/dashboard', label: 'Admin Summary', icon: BarChart2 },
          { to: '/admin/openings', label: 'Browse Openings', icon: Briefcase },
          { to: '/admin/matches', label: 'Review Matches', icon: Layers },
          { to: '/admin/close', label: 'Close Placements', icon: ShieldCheck }
        ];
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <aside className="w-80 h-[calc(100vh-2rem)] sticky top-4 left-4 bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between overflow-hidden shadow-sm">
      <div className="flex flex-col h-full">
        {/* Logo/Header */}
        <div className="flex items-center gap-3 mb-8 pb-6 border-b border-slate-100">
          <div className="bg-indigo-50 p-2.5 rounded-2xl border border-indigo-100">
            <Layers className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-xl font-black font-sans tracking-tight text-slate-800 flex flex-col select-none leading-none gap-0.5">
              DAUST 
              <span className="text-indigo-600 transform -skew-x-12 inline-block italic font-black text-sm uppercase tracking-wider mt-0.5">Career</span>
            </h1>
            <p className="text-[9px] text-slate-400 font-bold tracking-wider uppercase mt-1">Placement Portal</p>
          </div>
        </div>

        {/* Profile Card Summary */}
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl mb-8 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-indigo-600 shrink-0">
            {user.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="truncate">
            <h4 className="text-sm font-semibold text-slate-800 truncate">{user.full_name}</h4>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-2.5">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => 
                  `flex items-center gap-3.5 px-5 py-3.5 rounded-2xl text-sm font-medium transition-all duration-150 border ${
                    isActive 
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-100 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 border-transparent'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Logout button */}
      <button
        onClick={() => {
          onLogout();
          navigate('/login');
        }}
        className="w-full flex items-center gap-3.5 px-5 py-3.5 rounded-2xl text-sm font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-all duration-150 cursor-pointer"
      >
        <LogOut className="w-5 h-5 shrink-0" />
        <span>Logout</span>
      </button>
    </aside>
  );
};

export default Sidebar;

