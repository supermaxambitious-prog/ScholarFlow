export type ClassLevel = '11' | '12';

export interface UserProfile {
  name: string;
  classLevel: ClassLevel;
  joinedDate: string;
}

export interface ProgressData {
  timeStudiedSeconds: number; // Total seconds today
  quizzesTaken: number;
  averageScore: number;
  completedChapters: string[]; // "Subject:Chapter"
}

export interface JournalEntry {
  id: string;
  date: string;
  content: string;
  mood?: string;
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  date: string;
}

export type Subject = 'Physics' | 'Chemistry' | 'Maths' | 'English' | 'Economics' | 'Computer Science';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface QuizResult {
  score: number;
  total: number;
  date: string;
  subject: Subject;
  difficulty: 'moderate' | 'difficult';
  chapter?: string;
}

export interface ExaminerFeedback {
  score: number;
  feedback: string;
  improvementTips: string[];
}

export interface Topic {
  id: string;
  name: string;
  completed: boolean;
}

export interface SyllabusTrackerData {
  [subject: string]: {
    [chapter: string]: Topic[];
  };
}