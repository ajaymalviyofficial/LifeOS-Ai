import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Activity,
  Wallet,
  CalendarClock,
  Bot,
  User,
  LogOut,
  Crown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/track', label: 'Track', icon: Activity },
  { to: '/finance', label: 'Finance', icon: Wallet },
  { to: '/routine', label: 'Routine', icon: CalendarClock },
  { to: '/ai', label: 'AI', icon: Bot },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth/login');
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-[#F9FAFB] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#1F2937] bg-[#0B101B]">
        <div className="flex items-center justify-center px-4 py-4 border-b border-[#1F2937]">
          <img
            src="/logo.png"
            alt="LifeOS — Plan. Track. Grow."
            className="h-12 w-auto object-contain"
          />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'text-[#9CA3AF] hover:bg-[#111827] hover:text-white'
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#1F2937] p-3 space-y-1">
          <NavLink
            to="/plans"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#22C55E]/15 text-[#22C55E]'
                  : 'text-[#9CA3AF] hover:bg-[#111827] hover:text-white'
              )
            }
          >
            <Crown className="h-4 w-4 text-[#22C55E]" />
            <span>Plans</span>
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#22C55E]/15 text-[#22C55E]'
                  : 'text-[#9CA3AF] hover:bg-[#111827] hover:text-white'
              )
            }
          >
            <User className="h-4 w-4" />
            <span className="truncate">{profile?.full_name || 'Profile'}</span>
          </NavLink>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F87171] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-[#1F2937] bg-[#0B101B]/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-[#22C55E]' : 'text-[#9CA3AF]'
                )
              }
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
