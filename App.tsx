import React, { useState, useEffect, Suspense, lazy } from 'react';
import Layout from './components/Layout';
import { UserProfile, ClassLevel } from './types';
import { StorageService } from './services/storageService';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';

// Lazy load components to split code chunks and improve initial load time
const Onboarding = lazy(() => import('./components/Onboarding'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const SyllabusNotes = lazy(() => import('./components/SyllabusNotes'));
const QuizArena = lazy(() => import('./components/QuizArena'));
const ExaminerMode = lazy(() => import('./components/ExaminerMode'));
const Planner = lazy(() => import('./components/Planner'));
const Journal = lazy(() => import('./components/Journal'));
const Mentors = lazy(() => import('./components/Mentors'));

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  // Global Timer State
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0); 

  useEffect(() => {
    const storedUser = StorageService.getUser();
    if (storedUser) {
      setUser(storedUser);
    }
    setLoading(false);
  }, []);

  // Timer Effect
  useEffect(() => {
    let interval: any;
    if (timerActive) {
      interval = setInterval(() => {
        setTimerSeconds(s => s + 1);
        setSessionSeconds(s => s + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timerActive]);

  const toggleTimer = () => {
    if (timerActive) {
      setTimerActive(false);
      // Log session
      if (sessionSeconds > 0) {
        StorageService.updateDailyProgress(format(new Date(), 'yyyy-MM-dd'), { timeStudiedSeconds: sessionSeconds });
        setSessionSeconds(0);
      }
    } else {
      setTimerActive(true);
    }
  };

  const resetTimer = () => {
      setTimerActive(false);
      if (sessionSeconds > 0) {
        StorageService.updateDailyProgress(format(new Date(), 'yyyy-MM-dd'), { timeStudiedSeconds: sessionSeconds });
      }
      setTimerSeconds(0);
      setSessionSeconds(0);
  };

  const handleLogout = () => {
    localStorage.removeItem('scholarflow_user');
    setUser(null);
  };

  const updateClass = (level: ClassLevel) => {
    if (user) {
      const updated = { ...user, classLevel: level };
      setUser(updated);
      StorageService.saveUser(updated);
    }
  };

  if (loading) return null;

  if (!user) {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={48}/>
        </div>
      }>
        <Onboarding onComplete={setUser} />
      </Suspense>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard user={user} />;
      case 'syllabus':
        return <SyllabusNotes classLevel={user.classLevel} />;
      case 'quiz':
        return <QuizArena />;
      case 'examiner':
        return <ExaminerMode classLevel={user.classLevel} />;
      case 'planner':
        return (
            <Planner 
                timerActive={timerActive}
                seconds={timerSeconds}
                toggleTimer={toggleTimer}
                resetTimer={resetTimer}
            />
        );
      case 'journal':
        return <Journal />;
      case 'mentors':
        return <Mentors />;
      default:
        return <Dashboard user={user} />;
    }
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      user={user} 
      onLogout={handleLogout}
      updateClass={updateClass}
      isTimerActive={timerActive}
      timerSeconds={timerSeconds}
    >
      <Suspense fallback={
        <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
          <div className="text-center">
            <Loader2 className="animate-spin text-primary mx-auto mb-4" size={48} />
            <p className="text-slate-400 text-sm animate-pulse">Loading content...</p>
          </div>
        </div>
      }>
        {renderContent()}
      </Suspense>
    </Layout>
  );
};

export default App;