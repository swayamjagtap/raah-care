import React from 'react';
import { Outlet, Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '@raah/auth';
import { ShieldAlert, LogOut } from 'lucide-react';
import { getRoleDisplayName, UserRole } from '@raah/shared-types';

const CURRENT_YEAR = new Date().getFullYear();

const getNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
    isActive
      ? 'bg-amber-100/80 text-amber-900 font-bold shadow-2xs'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
  }`;

export const AdminLayout: React.FC = () => {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const isDispatcher = profile?.role === UserRole.DISPATCHER;
  const portalName = isDispatcher ? 'RAAH Dispatcher Dashboard' : 'RAAH Admin & Control Centre';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-2 font-bold text-amber-600 text-lg shrink-0">
              <ShieldAlert className="h-6 w-6 text-amber-600" />
              <span>{portalName}</span>
            </Link>
            {profile && (
              <nav className="hidden md:flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <NavLink to="/dashboard" className={getNavLinkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/control-centre" className={getNavLinkClass}>
                  Control Centre
                </NavLink>
                <NavLink to="/emergencies" className={getNavLinkClass}>
                  Emergencies
                </NavLink>
                <NavLink to="/ambulances" className={getNavLinkClass}>
                  Ambulances
                </NavLink>
                <NavLink to="/hospitals" className={getNavLinkClass}>
                  Hospitals
                </NavLink>
                <NavLink to="/users" className={getNavLinkClass}>
                  Users
                </NavLink>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {profile ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-sm font-semibold text-slate-900 leading-tight">
                    {profile.name}
                  </span>
                  <span className="text-xs text-amber-700 font-medium">
                    {getRoleDisplayName(profile.role)}
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors shadow-xs"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>&copy; {CURRENT_YEAR} RAAH Unified Emergency Control Centre. Restricted Operation Terminal.</span>
          <span className="font-medium text-slate-400">Emergency Network Oversight</span>
        </div>
      </footer>
    </div>
  );
};
