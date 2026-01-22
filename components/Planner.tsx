import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storageService';
import { GeminiService } from '../services/geminiService';
import { TodoItem, Subject, Topic } from '../types';
import { Plus, Check, Trash2, Calendar as CalIcon, Play, Pause, Square, Clock, ChevronLeft, ChevronRight, BarChart3, ListChecks, ArrowLeft } from 'lucide-react';
import { 
    format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, 
    addMonths, subMonths, startOfWeek, endOfWeek, isSameMonth, startOfDay, isBefore, subDays
} from 'date-fns';

const subjects: Subject[] = ['Physics', 'Chemistry', 'Maths', 'English', 'Economics', 'Computer Science'];

interface Props {
    timerActive: boolean;
    seconds: number;
    toggleTimer: () => void;
    resetTimer: () => void;
}

const Planner: React.FC<Props> = ({ timerActive, seconds, toggleTimer, resetTimer }) => {
  const [activeTab, setActiveTab] = useState<'daily' | 'syllabus'>('daily');
  
  // Daily Planner State
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [allTodos, setAllTodos] = useState<TodoItem[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [weeklyStats, setWeeklyStats] = useState<{date: string, seconds: number}[]>([]);
  const [efficiency, setEfficiency] = useState({ done: 0, total: 0, percent: 0 });
  
  // Syllabus Tracker State
  const [trackerData, setTrackerData] = useState(StorageService.getSyllabusTracker());
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [trackerChapters, setTrackerChapters] = useState<string[]>([]);
  const [selectedTrackerChapter, setSelectedTrackerChapter] = useState<string | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);

  // Auto-update date if device day changes
  useEffect(() => {
    const interval = setInterval(() => {
        const now = new Date();
        // If selected date was "today" but date changed, update it.
        // Or just force re-render logic if we want "Today" indicator to move.
        // We will just update currentMonth/selectedDate if user is viewing "today"
        if (isSameDay(selectedDate, subDays(now, 1))) {
           // If selected date became yesterday (day rollover)
           // Optional: auto switch? Let's just keep the indicator accurate.
           // Trigger re-render by setting dummy state or just rely on render.
        }
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [selectedDate]);

  useEffect(() => {
    // Load all todos initially
    const loaded = StorageService.getTodos();
    setAllTodos(loaded);
    setWeeklyStats(StorageService.getWeeklyProgress());
  }, [seconds]); // Refresh stats when timer updates/stops (seconds change triggers re-renders)

  // Filter todos when selectedDate or allTodos changes
  useEffect(() => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const daysTodos = allTodos.filter(t => t.date.startsWith(dateStr));
    setTodos(daysTodos);

    const done = daysTodos.filter(t => t.completed).length;
    const total = daysTodos.length;
    setEfficiency({ 
        done, 
        total, 
        percent: total > 0 ? Math.round((done / total) * 100) : 0 
    });
  }, [selectedDate, allTodos]);

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    const todo: TodoItem = {
      id: Date.now().toString(),
      text: newTodo,
      completed: false,
      date: format(selectedDate, 'yyyy-MM-dd')
    };
    const updated = [todo, ...allTodos];
    setAllTodos(updated);
    StorageService.saveTodos(updated);
    setNewTodo('');
  };

  const toggleTodo = (id: string) => {
    const updated = allTodos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    setAllTodos(updated);
    StorageService.saveTodos(updated);
  };

  const deleteTodo = (id: string) => {
    const updated = allTodos.filter(t => t.id !== id);
    setAllTodos(updated);
    StorageService.saveTodos(updated);
  };

  // Syllabus Tracker Functions
  const loadTrackerChapters = async (subject: Subject) => {
      setSelectedSubject(subject);
      setSelectedTrackerChapter(null);
      setTopics([]);
      
      const user = StorageService.getUser();
      if (!user) return;

      const cached = StorageService.getCachedSyllabus(user.classLevel, subject);
      if (cached) {
          setTrackerChapters(cached);
      } else {
          const fetched = await GeminiService.getSyllabus(user.classLevel, subject);
          StorageService.cacheSyllabus(user.classLevel, subject, fetched);
          setTrackerChapters(fetched);
      }
  };

  const loadTopics = async (chapter: string) => {
      setSelectedTrackerChapter(chapter);
      if (!selectedSubject) return;

      // Check storage first
      const stored = trackerData[selectedSubject]?.[chapter];
      if (stored && stored.length > 0) {
          setTopics(stored);
          return;
      }

      setLoadingTopics(true);
      const user = StorageService.getUser();
      if (user) {
          const fetchedTopics = await GeminiService.getChapterTopics(user.classLevel, selectedSubject, chapter);
          setTopics(fetchedTopics);
          StorageService.updateSyllabusTracker(selectedSubject, chapter, fetchedTopics);
          setTrackerData(StorageService.getSyllabusTracker()); // Update local state
      }
      setLoadingTopics(false);
  };

  const toggleTopic = (topicId: string) => {
      if (!selectedSubject || !selectedTrackerChapter) return;
      const updatedTopics = topics.map(t => t.id === topicId ? { ...t, completed: !t.completed } : t);
      setTopics(updatedTopics);
      StorageService.updateSyllabusTracker(selectedSubject, selectedTrackerChapter, updatedTopics);
      setTrackerData(StorageService.getSyllabusTracker());
  };

  // Calendar Logic
  const daysInMonth = eachDayOfInterval({
      start: startOfWeek(startOfMonth(currentMonth)),
      end: endOfWeek(endOfMonth(currentMonth))
  });

  const nextMonth = () => {
      if (currentMonth.getFullYear() < 2030) {
          setCurrentMonth(addMonths(currentMonth, 1));
      }
  };
  
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const formatTime = (totalSeconds: number) => {
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const s = totalSeconds % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  const formatShortTime = (totalSeconds: number) => {
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      if (h > 0) return `${h}h ${m}m`;
      return `${m}m`;
  }

  // Date Check for adding tasks
  const isDatePast = isBefore(startOfDay(selectedDate), startOfDay(new Date()));

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
        {/* Top Nav */}
        <div className="flex space-x-4 mb-6 bg-surface p-2 rounded-xl border border-white/5 w-fit">
            <button 
                onClick={() => setActiveTab('daily')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'daily' ? 'bg-primary text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
                Daily Schedule
            </button>
            <button 
                onClick={() => setActiveTab('syllabus')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'syllabus' ? 'bg-primary text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
                Syllabus Checklist
            </button>
        </div>

        {activeTab === 'daily' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden">
            {/* Left Column: Calendar & Timer */}
            <div className="lg:col-span-5 space-y-6 flex flex-col overflow-y-auto">
                {/* Calendar */}
                <div className="bg-surface border border-white/5 rounded-2xl p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-bold flex items-center gap-2">
                            <CalIcon className="text-purple-500" /> {format(currentMonth, 'MMMM yyyy')}
                        </h3>
                        <div className="flex gap-2">
                            <button onClick={prevMonth} className="p-1 hover:bg-slate-800 rounded"><ChevronLeft size={20}/></button>
                            <button onClick={nextMonth} className="p-1 hover:bg-slate-800 rounded"><ChevronRight size={20}/></button>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-sm">
                        {['S','M','T','W','T','F','S'].map(d => (
                            <div key={d} className="text-slate-500 font-bold py-2">{d}</div>
                        ))}
                        {daysInMonth.map((day, i) => {
                            const isSelected = isSameDay(day, selectedDate);
                            const isCurrentMonth = isSameMonth(day, currentMonth);
                            return (
                                <button 
                                    key={i} 
                                    onClick={() => setSelectedDate(day)}
                                    className={`aspect-square flex flex-col items-center justify-center rounded-lg relative transition-all ${
                                        !isCurrentMonth ? 'opacity-30' : ''
                                    } ${
                                        isSelected 
                                            ? 'bg-primary text-white shadow-lg shadow-primary/25 scale-105 z-10' 
                                            : 'text-slate-300 hover:bg-slate-800'
                                    } ${
                                        isToday(day) && !isSelected ? 'border border-primary text-primary' : ''
                                    }`}
                                >
                                    <span className="font-medium">{format(day, 'd')}</span>
                                    {/* Dot for tasks */}
                                    {allTodos.some(t => t.date.startsWith(format(day, 'yyyy-MM-dd'))) && (
                                        <span className={`w-1 h-1 rounded-full mt-1 ${isSelected ? 'bg-white' : 'bg-emerald-500'}`}></span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Study Timer */}
                <div className="bg-surface border border-white/5 rounded-2xl p-6 text-center flex-1 flex flex-col justify-center">
                    <h3 className="text-xl font-bold mb-6 flex items-center justify-center gap-2">
                        <Clock className="text-blue-500" /> Focus Timer
                    </h3>
                    <div className="text-6xl font-black text-white font-mono mb-8 tracking-wider">
                        {formatTime(seconds)}
                    </div>
                    <div className="flex justify-center gap-4">
                        <button 
                            onClick={toggleTimer}
                            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg ${
                                timerActive 
                                    ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20' 
                                    : 'bg-primary hover:bg-indigo-600 shadow-indigo-500/20'
                            }`}
                        >
                            {timerActive ? <Pause size={28} className="text-white fill-current" /> : <Play size={28} className="text-white ml-1 fill-current" />}
                        </button>
                        <button 
                            onClick={resetTimer}
                            className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
                        >
                            <Square size={24} className="fill-current" />
                        </button>
                    </div>
                    <p className="mt-6 text-sm text-slate-500">
                        Study Time Logged: <span className="text-slate-300 font-bold">{formatShortTime(weeklyStats.find(s => s.date === format(new Date(), 'yyyy-MM-dd'))?.seconds || 0)}</span> today
                    </p>
                </div>
            </div>

            {/* Right Column: Tasks & Stats */}
            <div className="lg:col-span-7 space-y-6 flex flex-col overflow-y-auto">
                {/* Tasks */}
                <div className="bg-surface border border-white/5 rounded-2xl p-6 flex-1 flex flex-col min-h-[400px]">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-xl font-bold flex items-center gap-2">
                                <Check className="text-emerald-500" /> Tasks for {format(selectedDate, 'MMM do')}
                            </h3>
                            <div className="text-xs text-slate-400 mt-1 flex gap-2">
                                <span>Efficiency: {efficiency.percent}%</span>
                                <span>({efficiency.done}/{efficiency.total} completed)</span>
                            </div>
                        </div>
                        <div className="h-2 w-24 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${efficiency.percent}%` }}></div>
                        </div>
                    </div>
                    
                    <form onSubmit={addTodo} className="flex gap-2 mb-6">
                        <input 
                            type="text" 
                            value={newTodo}
                            onChange={(e) => setNewTodo(e.target.value)}
                            disabled={isDatePast}
                            placeholder={isDatePast ? "Cannot add tasks to past dates" : `Add task for ${format(selectedDate, 'MMM d')}...`}
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <button type="submit" disabled={isDatePast} className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white px-4 rounded-xl transition-colors">
                            <Plus size={24} />
                        </button>
                    </form>

                    <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                        {todos.length === 0 && (
                            <div className="text-center py-10 opacity-50">
                                <Check size={48} className="mx-auto mb-2 text-slate-600" />
                                <p>No tasks planned for this day.</p>
                            </div>
                        )}
                        {todos.map(todo => (
                            <div key={todo.id} className="flex items-center gap-3 bg-slate-900/50 p-4 rounded-xl group hover:bg-slate-900 transition-colors border border-transparent hover:border-slate-700">
                                <button 
                                    onClick={() => toggleTodo(todo.id)}
                                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                        todo.completed ? 'bg-emerald-500 border-emerald-500' : 'border-slate-500 hover:border-emerald-500'
                                    }`}
                                >
                                    {todo.completed && <Check size={14} className="text-white" />}
                                </button>
                                <span className={`flex-1 ${todo.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                                    {todo.text}
                                </span>
                                <button onClick={() => deleteTodo(todo.id)} className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Weekly Stats */}
                <div className="bg-surface border border-white/5 rounded-2xl p-6 h-48">
                    <h3 className="text-sm font-bold flex items-center gap-2 mb-4 text-slate-400 uppercase tracking-wider">
                        <BarChart3 size={16} /> Past 7 Days Study Log
                    </h3>
                    <div className="flex items-end justify-between h-24 gap-2">
                        {weeklyStats.map((stat, i) => {
                            const max = Math.max(...weeklyStats.map(s => s.seconds), 3600); 
                            const height = Math.max((stat.seconds / max) * 100, 5);
                            return (
                                <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                                    <div className="w-full bg-slate-800 rounded-t-lg relative flex items-end justify-center overflow-hidden">
                                        <div 
                                            className="w-full bg-blue-500/80 group-hover:bg-blue-500 transition-all rounded-t-lg"
                                            style={{ height: `${height}%` }}
                                        ></div>
                                        <div className="absolute bottom-full mb-1 text-[10px] bg-black/80 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20">
                                            {formatShortTime(stat.seconds)}
                                        </div>
                                    </div>
                                    <span className="text-xs text-slate-500 font-mono">
                                        {format(new Date(stat.date), 'EE')}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
            </div>
        )}

        {activeTab === 'syllabus' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden">
                {/* Sidebar - Subjects & Chapters */}
                <div className="lg:col-span-4 bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col">
                    <div className="p-4 bg-slate-900/50 border-b border-white/5">
                        <h3 className="font-bold flex items-center gap-2"><ListChecks size={20}/> Subjects</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2">
                        {!selectedSubject ? (
                            <div className="space-y-1">
                                {subjects.map(sub => (
                                    <button
                                        key={sub}
                                        onClick={() => loadTrackerChapters(sub)}
                                        className="w-full text-left px-4 py-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-white transition-all flex justify-between"
                                    >
                                        {sub} <ChevronRight size={16} />
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div>
                                <button 
                                    onClick={() => {setSelectedSubject(null); setSelectedTrackerChapter(null);}}
                                    className="mb-4 text-sm flex items-center gap-1 text-primary hover:underline px-2"
                                >
                                    <ArrowLeft size={14} /> Back to Subjects
                                </button>
                                <h4 className="px-2 font-bold text-lg mb-2 text-white">{selectedSubject}</h4>
                                <div className="space-y-1">
                                    {trackerChapters.map((ch, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => loadTopics(ch)}
                                            className={`w-full text-left px-4 py-3 rounded-xl transition-all ${
                                                selectedTrackerChapter === ch 
                                                ? 'bg-primary/20 text-white border border-primary/20' 
                                                : 'text-slate-400 hover:bg-slate-800'
                                            }`}
                                        >
                                            {ch}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Main - Checklist */}
                <div className="lg:col-span-8 bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col p-6">
                    {!selectedTrackerChapter ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                            <ListChecks size={48} className="mb-4 opacity-50" />
                            <p>Select a subject and chapter to view the checklist.</p>
                        </div>
                    ) : (
                        <>
                            <div className="mb-6">
                                <h3 className="text-2xl font-bold mb-1">{selectedTrackerChapter}</h3>
                                <div className="text-sm text-slate-400">
                                    {topics.length > 0 && (
                                        <span>{topics.filter(t => t.completed).length} / {topics.length} topics completed</span>
                                    )}
                                </div>
                                {/* Progress Bar */}
                                {topics.length > 0 && (
                                    <div className="h-2 w-full bg-slate-800 rounded-full mt-3 overflow-hidden">
                                        <div 
                                            className="h-full bg-secondary transition-all duration-500"
                                            style={{ width: `${(topics.filter(t => t.completed).length / topics.length) * 100}%` }}
                                        ></div>
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-2">
                                {loadingTopics ? (
                                    <div className="flex items-center justify-center h-40 text-slate-400 gap-2">
                                        <Clock className="animate-spin" /> Fetching topics...
                                    </div>
                                ) : (
                                    topics.map(topic => (
                                        <div 
                                            key={topic.id}
                                            className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-800/50 transition-colors cursor-pointer"
                                            onClick={() => toggleTopic(topic.id)}
                                        >
                                            <div className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                                                topic.completed ? 'bg-secondary border-secondary' : 'border-slate-500'
                                            }`}>
                                                {topic.completed && <Check size={14} className="text-white" />}
                                            </div>
                                            <span className={`flex-1 ${topic.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                                                {topic.name}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        )}
    </div>
  );
};

export default Planner;