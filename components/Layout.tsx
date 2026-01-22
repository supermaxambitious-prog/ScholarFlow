import React, { useState } from 'react';
import { 
  LayoutDashboard, BookOpen, BrainCircuit, PenTool, 
  CalendarDays, BookMarked, MessagesSquare, Settings, Menu, X, LogOut, Clock
} from 'lucide-react';
import { UserProfile } from '../types';

interface Props {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: UserProfile;
  onLogout: () => void;
  updateClass: (level: '11' | '12') => void;
  isTimerActive: boolean;
  timerSeconds: number;
}

const Layout: React.FC<Props> = ({ children, activeTab, setActiveTab, user, onLogout, updateClass, isTimerActive, timerSeconds }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'syllabus', label: 'Syllabus & Notes', icon: BookOpen },
    { id: 'quiz', label: 'Quiz Arena', icon: BrainCircuit },
    { id: 'examiner', label: 'Examiner Mode', icon: PenTool },
    { id: 'planner', label: 'Planner', icon: CalendarDays },
    { id: 'journal', label: 'Journal', icon: BookMarked },
    { id: 'mentors', label: 'Mentors', icon: MessagesSquare },
  ];

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-background text-slate-100 flex">
      {/* Mobile Menu Button */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-surface rounded-lg lg:hidden"
      >
        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-surface/90 backdrop-blur-xl border-r border-white/5 transform transition-transform duration-300 ease-in-out z-40 lg:translate-x-0 lg:static ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg"></div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">ScholarFlow</span>
          </div>

          <div className="flex-1 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeTab === item.id 
                    ? 'bg-primary/20 text-white shadow-lg shadow-primary/10' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <item.icon size={20} className={activeTab === item.id ? 'text-primary' : ''} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="pt-6 border-t border-white/5 space-y-4">
             {/* Timer Indicator */}
             {isTimerActive && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl flex items-center gap-3 animate-pulse">
                    <Clock size={16} className="text-amber-500" />
                    <div>
                        <p className="text-xs text-amber-500 font-bold uppercase">Focusing</p>
                        <p className="text-sm font-mono text-white">{formatTime(timerSeconds)}</p>
                    </div>
                </div>
             )}

            <div className="bg-slate-900/50 p-4 rounded-xl">
              <p className="text-xs text-slate-500 mb-1">CURRENT CLASS</p>
              <div className="flex items-center justify-between">
                <span className="font-bold text-lg">Class {user.classLevel}</span>
                <button 
                  onClick={() => updateClass(user.classLevel === '11' ? '12' : '11')}
                  className="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded border border-slate-700 transition-colors"
                >
                  Switch
                </button>
              </div>
            </div>
            
            <button 
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
            >
              <LogOut size={20} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden relative">
        <div className="p-4 lg:p-8 max-w-7xl mx-auto min-h-screen">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;