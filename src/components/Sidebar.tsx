import React from 'react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  BrainCircuit, 
  Flame, 
  Timer, 
  BookOpen, 
  BarChart3, 
  UserCircle,
  Sparkles,
  X
} from 'lucide-react';
import { UserProfile } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  profile: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ currentTab, setCurrentTab, profile, isOpen, onClose }: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'AI Smart Dashboard', icon: LayoutDashboard },
    { id: 'planner', label: 'AI Dynamic Planner', icon: CalendarDays },
    { id: 'tasks', label: 'AI Task Breakdown', icon: BrainCircuit },
    { id: 'focus', label: 'AI Focus Coach', icon: Timer },
    { id: 'study', label: 'AI Study Assistant', icon: BookOpen },
    { id: 'analytics', label: 'Gamified Stats', icon: BarChart3 },
    { id: 'profile', label: 'Coaching Settings', icon: UserCircle },
  ];

  const calculateXpProgress = () => {
    const nextLevelXp = profile.level * 1000;
    const progress = (profile.xp / nextLevelXp) * 100;
    return Math.min(progress, 100);
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="lg:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 transition-opacity duration-300"
        />
      )}

      {/* Sidebar Container */}
      <div className={`w-80 border-r border-slate-200 bg-white flex flex-col h-screen fixed top-0 left-0 z-40 text-slate-800 font-sans transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        {/* Brand Logo & Close Button on Mobile */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-xl flex items-center justify-center font-bold text-white shadow-md shadow-indigo-500/20 text-sm">
              TP
            </div>
            <div>
              <h1 className="font-display font-bold tracking-tight text-slate-900 text-base">TaskPilot</h1>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">Pulse AI // Workspace</p>
            </div>
          </div>
          
          {/* Close button for Mobile Drawer view */}
          <button 
            onClick={onClose}
            className="lg:hidden p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors focus:outline-none"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Streak Badge (Only visible on Sidebar layout) */}
        <div className="px-6 pt-4">
          <div className="flex items-center justify-between bg-amber-50 text-amber-800 px-4 py-2.5 rounded-xl border border-amber-200 text-xs font-bold uppercase tracking-wider">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500 animate-pulse" />
              <span>{profile.streak} Day Streak</span>
            </div>
          </div>
        </div>

        {/* Gamified Rank Card */}
        <div className="m-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-bold text-indigo-600 text-sm">
                {profile.level}
              </div>
              <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-[8px] text-white px-1.5 py-0.5 rounded-full font-bold uppercase">
                LVL
              </div>
            </div>
            <div className="flex-1">
              <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Focus Score / Rank</div>
              <div className="text-sm font-bold text-slate-900">Deep Work Architect</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-1.5 font-mono uppercase tracking-wider">
              <span>XP: {profile.xp}</span>
              <span>Next: {profile.level * 1000}</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-1000"
                style={{ width: `${calculateXpProgress()}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  onClose(); // Automatically close mobile drawer when clicked
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 text-left font-medium text-xs tracking-wide border cursor-pointer ${
                  isActive 
                    ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-xs' 
                    : 'text-slate-600 border-transparent hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Tips / Burnout Protection */}
        <div className="p-4 m-4 rounded-2xl bg-indigo-50/80 border border-indigo-100 text-xs">
          <div className="font-bold text-indigo-950 mb-1 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Burnout Protection</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Gemini detected high latency workloads. Try breaking up assignments into 20m sprint segments.
          </p>
        </div>
      </div>
    </>
  );
}
