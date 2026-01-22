import React, { useState, useEffect } from 'react';
import { Subject, QuizQuestion, QuizResult } from '../types';
import { GeminiService } from '../services/geminiService';
import { StorageService } from '../services/storageService';
import { Loader2, CheckCircle, XCircle, AlertCircle, Play, RefreshCw, Trophy, Sparkles } from 'lucide-react';
import { format } from 'date-fns';

const subjects: Subject[] = ['Physics', 'Chemistry', 'Maths', 'English', 'Economics', 'Computer Science'];

const QuizArena: React.FC = () => {
  const [step, setStep] = useState<'setup' | 'loading' | 'quiz' | 'result'>('setup');
  
  // Setup State
  const [subject, setSubject] = useState<Subject>('Physics');
  const [chapter, setChapter] = useState('');
  const [availableChapters, setAvailableChapters] = useState<string[]>([]);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [level, setLevel] = useState<'moderate' | 'difficult'>('moderate');
  const [count, setCount] = useState<number>(20);

  // Quiz State
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]); // stores index of selected option
  const [score, setScore] = useState(0);
  const [aiFeedback, setAiFeedback] = useState<string>('');
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  // Load chapters when subject changes
  useEffect(() => {
    const loadChapters = async () => {
        setLoadingChapters(true);
        setChapter('');
        // We need the user's class level. We'll grab it from storage since this component doesn't receive it as prop
        const user = StorageService.getUser();
        if (user) {
            // Check cache
            const cached = StorageService.getCachedSyllabus(user.classLevel, subject);
            if (cached) {
                setAvailableChapters(cached);
                if(cached.length > 0) setChapter(cached[0]);
            } else {
                // Fetch
                const fetched = await GeminiService.getSyllabus(user.classLevel, subject);
                StorageService.cacheSyllabus(user.classLevel, subject, fetched);
                setAvailableChapters(fetched);
                if(fetched.length > 0) setChapter(fetched[0]);
            }
        }
        setLoadingChapters(false);
    };
    loadChapters();
  }, [subject]);

  const startQuiz = async () => {
    if (!chapter.trim()) {
        alert("Please select a chapter");
        return;
    }
    setStep('loading');
    const qs = await GeminiService.generateQuiz(subject, chapter, level, count);
    if (qs.length === 0) {
        alert("Failed to generate quiz. Please try again.");
        setStep('setup');
        return;
    }
    setQuestions(qs);
    setAnswers(new Array(qs.length).fill(-1));
    setStep('quiz');
    setCurrentQIndex(0);
  };

  const handleAnswer = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQIndex] = optionIndex;
    setAnswers(newAnswers);
  };

  const submitQuiz = async () => {
    let newScore = 0;
    questions.forEach((q, idx) => {
        if (answers[idx] === q.correctAnswerIndex) newScore++;
    });
    setScore(newScore);

    // Save Result
    const percentage = (newScore / questions.length) * 100;
    const result: QuizResult = {
        score: percentage,
        total: questions.length,
        date: new Date().toISOString(),
        subject,
        difficulty: level,
        chapter: chapter // Save chapter name
    };
    StorageService.addQuizResult(result);
    StorageService.updateDailyProgress(format(new Date(), 'yyyy-MM-dd'), { averageScore: percentage });

    setStep('result');

    // Generate AI Feedback
    setLoadingFeedback(true);
    const feedback = await GeminiService.getQuizFeedback(subject, chapter, newScore, questions.length, level);
    setAiFeedback(feedback);
    setLoadingFeedback(false);
  };

  if (step === 'setup') {
    return (
      <div className="max-w-2xl mx-auto bg-surface border border-white/5 rounded-2xl p-8">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Trophy className="text-primary" /> Quiz Arena
        </h2>
        
        <div className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Subject</label>
                <div className="grid grid-cols-3 gap-2">
                    {subjects.map(sub => (
                        <button
                            key={sub}
                            onClick={() => setSubject(sub)}
                            className={`px-3 py-2 rounded-lg text-sm border transition-all ${
                                subject === sub 
                                ? 'bg-primary/20 border-primary text-white' 
                                : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                        >
                            {sub}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Chapter/Topic</label>
                {loadingChapters ? (
                    <div className="flex items-center gap-2 text-slate-400 p-3 bg-slate-900 border border-slate-700 rounded-xl">
                        <Loader2 size={18} className="animate-spin" /> Loading chapters...
                    </div>
                ) : (
                    <select
                        value={chapter}
                        onChange={(e) => setChapter(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-primary outline-none"
                    >
                        <option value="" disabled>Select a chapter</option>
                        {availableChapters.map((ch, idx) => (
                            <option key={idx} value={ch}>{ch}</option>
                        ))}
                    </select>
                )}
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Difficulty</label>
                    <select 
                        value={level} 
                        onChange={(e) => setLevel(e.target.value as any)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-primary outline-none"
                    >
                        <option value="moderate">School Level (Moderate)</option>
                        <option value="difficult">Competition Level (Difficult)</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Questions</label>
                    <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-700">
                        <button onClick={() => setCount(20)} className={`flex-1 py-2 rounded-lg text-sm ${count === 20 ? 'bg-surface text-white shadow' : 'text-slate-400'}`}>20</button>
                        <button onClick={() => setCount(30)} className={`flex-1 py-2 rounded-lg text-sm ${count === 30 ? 'bg-surface text-white shadow' : 'text-slate-400'}`}>30</button>
                    </div>
                </div>
            </div>

            <button 
                onClick={startQuiz}
                disabled={!chapter}
                className="w-full bg-primary hover:bg-indigo-600 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
                <Play size={20} /> Start Challenge
            </button>
        </div>
      </div>
    );
  }

  if (step === 'loading') {
      return (
          <div className="flex flex-col items-center justify-center h-96">
              <Loader2 className="animate-spin text-primary mb-4" size={48} />
              <h3 className="text-xl font-bold">Generating Questions...</h3>
              <p className="text-slate-400">Gemini is preparing your challenge.</p>
          </div>
      );
  }

  if (step === 'quiz') {
      const q = questions[currentQIndex];
      return (
        <div className="max-w-3xl mx-auto bg-surface border border-white/5 rounded-2xl p-6 md:p-8">
            <div className="flex justify-between items-center mb-6">
                <span className="text-slate-400 text-sm">Question {currentQIndex + 1} of {questions.length}</span>
                <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 capitalize">{level}</span>
            </div>
            
            <h3 className="text-xl md:text-2xl font-bold mb-8 leading-relaxed">{q.question}</h3>

            <div className="space-y-3 mb-8">
                {q.options.map((opt, idx) => (
                    <button
                        key={idx}
                        onClick={() => handleAnswer(idx)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                            answers[currentQIndex] === idx 
                                ? 'border-primary bg-primary/10 text-white' 
                                : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:border-slate-600'
                        }`}
                    >
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${answers[currentQIndex] === idx ? 'border-primary' : 'border-slate-500'}`}>
                            {answers[currentQIndex] === idx && <div className="w-3 h-3 bg-primary rounded-full" />}
                        </div>
                        {opt}
                    </button>
                ))}
            </div>

            <div className="flex justify-between">
                <button 
                    disabled={currentQIndex === 0}
                    onClick={() => setCurrentQIndex(prev => prev - 1)}
                    className="px-6 py-2 rounded-lg bg-slate-800 text-white disabled:opacity-50"
                >
                    Previous
                </button>
                
                {currentQIndex === questions.length - 1 ? (
                    <button 
                        onClick={submitQuiz}
                        className="px-8 py-2 rounded-lg bg-secondary text-white font-bold"
                    >
                        Submit Quiz
                    </button>
                ) : (
                    <button 
                        onClick={() => setCurrentQIndex(prev => prev + 1)}
                        className="px-6 py-2 rounded-lg bg-primary text-white"
                    >
                        Next
                    </button>
                )}
            </div>
        </div>
      );
  }

  // Result View
  return (
      <div className="max-w-4xl mx-auto">
          <div className="bg-surface border border-white/5 rounded-2xl p-8 mb-8 text-center">
                <div className="inline-block p-4 bg-gradient-to-br from-primary to-purple-600 rounded-full mb-4">
                    <Trophy size={48} className="text-white" />
                </div>
                <h2 className="text-3xl font-bold mb-2">Quiz Completed!</h2>
                <p className="text-slate-400 mb-6">You scored</p>
                <div className="text-6xl font-black text-white mb-6">
                    {score} <span className="text-2xl text-slate-500 font-normal">/ {questions.length}</span>
                </div>
                
                {/* AI Feedback Section */}
                <div className="bg-slate-900/50 border border-slate-700 p-6 rounded-xl max-w-lg mx-auto mb-6">
                    <h3 className="text-primary font-bold flex items-center justify-center gap-2 mb-2">
                        <Sparkles size={16} /> AI Expert Analysis
                    </h3>
                    {loadingFeedback ? (
                        <div className="flex justify-center text-slate-400 text-sm gap-2">
                            <Loader2 className="animate-spin" size={16} /> Analyzing performance...
                        </div>
                    ) : (
                        <p className="text-slate-300 text-sm leading-relaxed">{aiFeedback}</p>
                    )}
                </div>

                <button 
                    onClick={() => setStep('setup')}
                    className="px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl text-white flex items-center gap-2 mx-auto"
                >
                    <RefreshCw size={20} /> Take Another Quiz
                </button>
          </div>

          <div className="space-y-6">
              <h3 className="text-xl font-bold">Detailed Analysis</h3>
              {questions.map((q, idx) => {
                  const isCorrect = answers[idx] === q.correctAnswerIndex;
                  return (
                      <div key={idx} className={`bg-surface border rounded-2xl p-6 ${isCorrect ? 'border-emerald-500/30' : 'border-rose-500/30'}`}>
                          <div className="flex items-start gap-4 mb-4">
                              <div className={`mt-1 flex-shrink-0 ${isCorrect ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {isCorrect ? <CheckCircle size={24} /> : <XCircle size={24} />}
                              </div>
                              <div>
                                  <h4 className="text-lg font-medium mb-2">{q.question}</h4>
                                  <div className="text-sm text-slate-400 space-y-1 mb-4">
                                      <p>Your Answer: <span className={isCorrect ? 'text-emerald-400' : 'text-rose-400'}>{q.options[answers[idx]] || 'Skipped'}</span></p>
                                      {!isCorrect && <p>Correct Answer: <span className="text-emerald-400">{q.options[q.correctAnswerIndex]}</span></p>}
                                  </div>
                                  <div className="bg-slate-900/50 p-4 rounded-xl text-sm text-slate-300 flex items-start gap-2">
                                      <AlertCircle size={16} className="mt-0.5 text-primary flex-shrink-0" />
                                      <p>{q.explanation}</p>
                                  </div>
                              </div>
                          </div>
                      </div>
                  );
              })}
          </div>
      </div>
  );
};

export default QuizArena;