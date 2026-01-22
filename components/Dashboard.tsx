import React, { useEffect, useState } from 'react';
import { UserProfile, ProgressData, QuizResult } from '../types';
import { StorageService } from '../services/storageService';
import { GeminiService } from '../services/geminiService';
import { Clock, Trophy, Target, Quote, Flame, BarChart, History } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Props {
  user: UserProfile;
}

const Dashboard: React.FC<Props> = ({ user }) => {
  const [quote, setQuote] = useState("Loading inspiration...");
  const [streak, setStreak] = useState(0);
  const [taskEfficiency, setTaskEfficiency] = useState(0);
  const [completedChaptersCount, setCompletedChaptersCount] = useState(0);
  const [overallAvgScore, setOverallAvgScore] = useState(0);
  const [todayProgress, setTodayProgress] = useState<ProgressData>({
    timeStudiedSeconds: 0,
    quizzesTaken: 0,
    averageScore: 0,
    completedChapters: []
  });
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  useEffect(() => {
    // Fetch quote
    GeminiService.getMotivationalQuote().then(setQuote);

    // Get today's progress (mainly for study time)
    const today = format(new Date(), 'yyyy-MM-dd');
    const allProgress = StorageService.getProgress();
    if (allProgress[today]) {
      setTodayProgress(allProgress[today]);
    }
    
    // Calculate Stats
    setStreak(StorageService.getStreak());
    setTaskEfficiency(StorageService.getTaskEfficiency(today)); // Today's efficiency
    setCompletedChaptersCount(StorageService.getCompletedChaptersCount());
    setOverallAvgScore(StorageService.getOverallQuizAverage());

    // Prepare Recent Activity Logs
    const quizHistory = StorageService.getQuizHistory().map(q => ({
        type: 'quiz',
        date: q.date,
        title: q.chapter ? `${q.subject}: ${q.chapter}` : `Quiz: ${q.subject}`,
        desc: `Score: ${Math.round(q.score)}% (${q.difficulty})`,
        meta: `${q.total} Qs`
    }));

    const studyLogs = Object.entries(allProgress)
        .filter(([_, val]) => val.timeStudiedSeconds > 60) // Only significant sessions
        .map(([date, val]) => ({
            type: 'study',
            date: date,
            title: 'Study Session',
            desc: `${Math.floor(val.timeStudiedSeconds / 60)} minutes focus`,
            meta: format(new Date(date), 'EEEE')
        }));

    const merged = [...quizHistory, ...studyLogs]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10); // Show last 10
    
    setRecentLogs(merged);

  }, []);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-white">Hello, {user.name} 👋</h1>
        <p className="text-slate-400 mt-1">Ready to conquer Class {user.classLevel} today?</p>
      </header>

      {/* Quote Card */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
            <Quote size={120} />
        </div>
        <div className="relative z-10">
            <h3 className="text-white/80 font-medium mb-2 uppercase tracking-wide text-xs">Daily Motivation</h3>
            <p className="text-xl md:text-2xl font-bold text-white leading-relaxed">"{quote}"</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface border border-white/5 p-5 rounded-2xl">
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl">
              <Clock size={24} />
            </div>
            <span className="text-slate-400 text-sm font-medium">Study Time</span>
          </div>
          <p className="text-2xl font-bold text-white">{formatTime(todayProgress.timeStudiedSeconds)}</p>
          <p className="text-xs text-slate-500">Today</p>
        </div>

        <div className="bg-surface border border-white/5 p-5 rounded-2xl">
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <Trophy size={24} />
            </div>
            <span className="text-slate-400 text-sm font-medium">Avg Quiz Score</span>
          </div>
          <p className="text-2xl font-bold text-white">{overallAvgScore}%</p>
          <p className="text-xs text-slate-500">Global Average</p>
        </div>

        <div className="bg-surface border border-white/5 p-5 rounded-2xl">
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-rose-500/20 text-rose-400 rounded-xl">
              <Target size={24} />
            </div>
            <span className="text-slate-400 text-sm font-medium">Chapters Done</span>
          </div>
          <p className="text-2xl font-bold text-white">{completedChaptersCount}</p>
          <p className="text-xs text-slate-500">Syllabus Tracker</p>
        </div>

        <div className="bg-surface border border-white/5 p-5 rounded-2xl">
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl">
              <Flame size={24} />
            </div>
            <span className="text-slate-400 text-sm font-medium">Streak</span>
          </div>
          <p className="text-2xl font-bold text-white">{streak} Days</p>
          <p className="text-xs text-slate-500">Keep it up!</p>
        </div>

         <div className="bg-surface border border-white/5 p-5 rounded-2xl">
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-purple-500/20 text-purple-400 rounded-xl">
              <BarChart size={24} />
            </div>
            <span className="text-slate-400 text-sm font-medium">Task Efficiency</span>
          </div>
          <p className="text-2xl font-bold text-white">{taskEfficiency}%</p>
          <p className="text-xs text-slate-500">Today</p>
        </div>
      </div>
      
      {/* Recent Activity */}
      <div className="bg-surface border border-white/5 rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <History size={20} className="text-slate-400" /> Recent Activity
        </h3>
        <div className="space-y-3">
            {recentLogs.length === 0 ? (
                <p className="text-slate-500 text-sm py-4 text-center">No activity recorded yet. Start studying or taking quizzes!</p>
            ) : (
                recentLogs.map((log, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-3 bg-slate-900/50 rounded-xl border border-transparent hover:border-slate-700 transition-colors">
                        <div className={`p-2 rounded-lg ${log.type === 'quiz' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-blue-500/20 text-blue-500'}`}>
                            {log.type === 'quiz' ? <Trophy size={18} /> : <Clock size={18} />}
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-bold text-slate-200">{log.title}</h4>
                            <p className="text-xs text-slate-400">{log.desc}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-500 font-mono">
                                {log.type === 'quiz' ? format(parseISO(log.date), 'MMM d') : log.meta}
                            </p>
                        </div>
                    </div>
                ))
            )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;