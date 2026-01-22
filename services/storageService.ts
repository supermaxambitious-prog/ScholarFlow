import { UserProfile, ProgressData, JournalEntry, TodoItem, QuizResult, SyllabusTrackerData, Topic } from '../types';
import { format, subDays, parseISO, isSameDay } from 'date-fns';

const KEYS = {
  USER: 'scholarflow_user',
  PROGRESS: 'scholarflow_progress',
  JOURNAL: 'scholarflow_journal',
  TODO: 'scholarflow_todo',
  QUIZ_HISTORY: 'scholarflow_quiz_history',
  SYLLABUS: 'scholarflow_syllabus',
  SYLLABUS_TRACKER: 'scholarflow_syllabus_tracker',
};

export const StorageService = {
  getUser: (): UserProfile | null => {
    const data = localStorage.getItem(KEYS.USER);
    return data ? JSON.parse(data) : null;
  },
  saveUser: (user: UserProfile) => {
    localStorage.setItem(KEYS.USER, JSON.stringify(user));
  },
  
  getProgress: (): Record<string, ProgressData> => {
    const data = localStorage.getItem(KEYS.PROGRESS);
    return data ? JSON.parse(data) : {};
  },
  
  updateDailyProgress: (date: string, update: Partial<ProgressData>) => {
    const allProgress = StorageService.getProgress();
    const current = allProgress[date] || { timeStudiedSeconds: 0, quizzesTaken: 0, averageScore: 0, completedChapters: [] };
    
    const updated = { ...current, ...update };
    if (update.averageScore !== undefined && current.averageScore > 0) {
        // We actually track quiz history separately now for global average, but updating daily avg here is fine for simple stats
        updated.averageScore = (current.averageScore * current.quizzesTaken + update.averageScore) / (current.quizzesTaken + 1);
        updated.quizzesTaken = current.quizzesTaken + 1;
    } else if (update.timeStudiedSeconds !== undefined) {
        updated.timeStudiedSeconds = current.timeStudiedSeconds + update.timeStudiedSeconds;
    }

    allProgress[date] = updated;
    localStorage.setItem(KEYS.PROGRESS, JSON.stringify(allProgress));
  },

  getStreak: (): number => {
    const data = StorageService.getProgress();
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const yesterdayStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    
    let streak = 0;
    let dateCheck = new Date();
    
    const hasToday = !!data[todayStr];
    const hasYesterday = !!data[yesterdayStr];

    if (!hasToday && !hasYesterday) return 0;

    if (!hasToday && hasYesterday) {
        dateCheck = subDays(new Date(), 1);
    }

    while (true) {
        const dStr = format(dateCheck, 'yyyy-MM-dd');
        if (data[dStr]) {
            streak++;
            dateCheck = subDays(dateCheck, 1);
        } else {
            break;
        }
    }
    return streak;
  },

  getWeeklyProgress: (): { date: string, seconds: number }[] => {
      const data = StorageService.getProgress();
      const result = [];
      for (let i = 6; i >= 0; i--) {
          const d = subDays(new Date(), i);
          const dateStr = format(d, 'yyyy-MM-dd');
          result.push({
              date: dateStr,
              seconds: data[dateStr]?.timeStudiedSeconds || 0
          });
      }
      return result;
  },

  getJournal: (): JournalEntry[] => {
    const data = localStorage.getItem(KEYS.JOURNAL);
    return data ? JSON.parse(data) : [];
  },
  addJournalEntry: (entry: JournalEntry) => {
    const entries = StorageService.getJournal();
    localStorage.setItem(KEYS.JOURNAL, JSON.stringify([entry, ...entries]));
  },

  getTodos: (date?: string): TodoItem[] => {
    const data = localStorage.getItem(KEYS.TODO);
    const allTodos: TodoItem[] = data ? JSON.parse(data) : [];
    if (!date) return allTodos;
    return allTodos.filter(t => t.date.startsWith(date));
  },
  
  saveTodos: (todos: TodoItem[]) => {
    localStorage.setItem(KEYS.TODO, JSON.stringify(todos));
  },
  
  getTaskEfficiency: (date?: string): number => {
      // Defaults to today if no date provided, to show on Dashboard
      const targetDate = date || format(new Date(), 'yyyy-MM-dd');
      const todos = StorageService.getTodos(targetDate);
      if (todos.length === 0) return 0;
      const completed = todos.filter(t => t.completed).length;
      return Math.round((completed / todos.length) * 100);
  },

  getQuizHistory: (): QuizResult[] => {
    const data = localStorage.getItem(KEYS.QUIZ_HISTORY);
    return data ? JSON.parse(data) : [];
  },

  getOverallQuizAverage: (): number => {
      const history = StorageService.getQuizHistory();
      if (history.length === 0) return 0;
      const sum = history.reduce((acc, curr) => acc + curr.score, 0);
      return Math.round(sum / history.length);
  },

  addQuizResult: (result: QuizResult) => {
    const history = StorageService.getQuizHistory();
    localStorage.setItem(KEYS.QUIZ_HISTORY, JSON.stringify([result, ...history]));
  },

  getCachedSyllabus: (classLevel: string, subject: string): string[] | null => {
      const allSyllabus = JSON.parse(localStorage.getItem(KEYS.SYLLABUS) || '{}');
      return allSyllabus[`${classLevel}-${subject}`] || null;
  },
  cacheSyllabus: (classLevel: string, subject: string, chapters: string[]) => {
      const allSyllabus = JSON.parse(localStorage.getItem(KEYS.SYLLABUS) || '{}');
      allSyllabus[`${classLevel}-${subject}`] = chapters;
      localStorage.setItem(KEYS.SYLLABUS, JSON.stringify(allSyllabus));
  },

  getSyllabusTracker: (): SyllabusTrackerData => {
      const data = localStorage.getItem(KEYS.SYLLABUS_TRACKER);
      return data ? JSON.parse(data) : {};
  },
  
  updateSyllabusTracker: (subject: string, chapter: string, topics: Topic[]) => {
      const data = StorageService.getSyllabusTracker();
      if (!data[subject]) data[subject] = {};
      data[subject][chapter] = topics;
      localStorage.setItem(KEYS.SYLLABUS_TRACKER, JSON.stringify(data));
  },

  getCompletedChaptersCount: (): number => {
      const data = StorageService.getSyllabusTracker();
      let count = 0;
      Object.values(data).forEach(subjectData => {
          Object.values(subjectData).forEach(topics => {
              // A chapter is considered complete only if it has topics and all are marked completed
              if (topics.length > 0 && topics.every(t => t.completed)) {
                  count++;
              }
          });
      });
      return count;
  }
};