import React, { useState, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';
import { StorageService } from '../services/storageService';
import { Subject, ClassLevel, ExaminerFeedback } from '../types';
import { PenTool, Send, Loader2, Star, RefreshCcw } from 'lucide-react';

interface Props {
  classLevel: ClassLevel;
}

const subjects: Subject[] = ['Physics', 'Chemistry', 'Maths', 'English', 'Economics', 'Computer Science'];

const ExaminerMode: React.FC<Props> = ({ classLevel }) => {
  const [subject, setSubject] = useState<Subject>('Physics');
  const [availableChapters, setAvailableChapters] = useState<string[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<string>('');
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [loadingQ, setLoadingQ] = useState(false);
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<ExaminerFeedback | null>(null);

  useEffect(() => {
    const loadChapters = async () => {
        setLoadingChapters(true);
        setSelectedChapter('');
        // Check cache
        const cached = StorageService.getCachedSyllabus(classLevel, subject);
        if (cached) {
            setAvailableChapters(cached);
            if(cached.length > 0) setSelectedChapter(cached[0]);
        } else {
            // Fetch
            const fetched = await GeminiService.getSyllabus(classLevel, subject);
            StorageService.cacheSyllabus(classLevel, subject, fetched);
            setAvailableChapters(fetched);
            if(fetched.length > 0) setSelectedChapter(fetched[0]);
        }
        setLoadingChapters(false);
    };
    loadChapters();
  }, [subject, classLevel]);

  const getQuestion = async () => {
    setLoadingQ(true);
    setQuestion(null);
    setFeedback(null);
    setAnswer('');
    const promptSubject = selectedChapter ? `${subject} (Chapter: ${selectedChapter})` : subject;
    // We modify the service call lightly by prepending chapter if available, or we could update service interface
    // For minimal changes, we'll pass the composite string as subject or update logic inside component to form a prompt
    // Let's rely on the service to take a "subject" string which can be "Physics - Thermodynamics"
    const q = await GeminiService.generateSubjectiveQuestion(promptSubject, classLevel);
    setQuestion(q);
    setLoadingQ(false);
  };

  const submitAnswer = async () => {
    if (!answer.trim() || !question) return;
    setGrading(true);
    const result = await GeminiService.examineAnswer(question, answer, subject);
    setFeedback(result);
    setGrading(false);
  };

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
         <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold flex items-center gap-2">
                <PenTool className="text-accent" /> Examiner Mode
            </h2>
         </div>
         <div className="flex gap-2">
            <select 
                value={subject} 
                onChange={(e) => setSubject(e.target.value as Subject)}
                className="bg-surface border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-accent outline-none flex-1"
            >
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {loadingChapters ? (
                <div className="flex items-center justify-center px-3 bg-slate-800 rounded-lg">
                    <Loader2 size={16} className="animate-spin text-slate-400" />
                </div>
            ) : (
                 <select 
                    value={selectedChapter} 
                    onChange={(e) => setSelectedChapter(e.target.value)}
                    className="bg-surface border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-accent outline-none flex-1 truncate"
                >
                    <option value="">Any Chapter</option>
                    {availableChapters.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            )}
         </div>
      </div>

      {!question && !loadingQ && (
          <div className="flex-1 flex flex-col items-center justify-center bg-surface border border-white/5 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                  <PenTool size={32} className="text-slate-400" />
              </div>
              <h3 className="text-xl font-bold mb-2">Ready for your Viva?</h3>
              <p className="text-slate-400 mb-6 max-w-md">
                  The AI Examiner will ask you a conceptual question from 
                  <span className="text-accent"> {selectedChapter || subject}</span>.
              </p>
              <button 
                onClick={getQuestion}
                className="px-8 py-3 bg-accent hover:bg-rose-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-rose-500/20"
              >
                  Start Examination
              </button>
          </div>
      )}

      {loadingQ && (
          <div className="flex-1 flex items-center justify-center">
              <Loader2 className="animate-spin text-accent" size={48} />
          </div>
      )}

      {question && (
          <div className="flex-1 flex flex-col gap-4 overflow-y-auto pb-4">
              {/* Question Card */}
              <div className="bg-surface border border-white/5 p-6 rounded-2xl animate-fade-in">
                  <span className="text-xs text-accent font-bold uppercase tracking-wider mb-2 block">Question</span>
                  <p className="text-xl font-medium">{question}</p>
              </div>

              {/* Feedback Card */}
              {feedback && (
                  <div className="bg-slate-900/50 border border-slate-700 p-6 rounded-2xl animate-fade-in">
                      <div className="flex items-center justify-between mb-4">
                          <h4 className="font-bold text-lg">Examiner's Verdict</h4>
                          <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                  <Star key={s} size={20} className={s <= feedback.score ? 'text-yellow-400 fill-yellow-400' : 'text-slate-700'} />
                              ))}
                          </div>
                      </div>
                      <p className="text-slate-300 mb-4">{feedback.feedback}</p>
                      
                      {feedback.improvementTips.length > 0 && (
                          <div className="bg-surface p-4 rounded-xl">
                              <p className="text-sm font-bold text-slate-400 mb-2">Improvement Tips</p>
                              <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                                  {feedback.improvementTips.map((tip, i) => <li key={i}>{tip}</li>)}
                              </ul>
                          </div>
                      )}

                       <button 
                        onClick={getQuestion}
                        className="mt-6 w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-white flex items-center justify-center gap-2"
                      >
                          <RefreshCcw size={18} /> Next Question
                      </button>
                  </div>
              )}

              {/* Input Area */}
              {!feedback && (
                  <div className="flex-1 flex flex-col mt-4">
                      <textarea
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="Type your detailed answer here..."
                        className="flex-1 w-full bg-surface border border-white/10 rounded-2xl p-4 text-white resize-none focus:outline-none focus:border-accent/50 transition-colors"
                      />
                      <button
                        onClick={submitAnswer}
                        disabled={grading || !answer.trim()}
                        className="mt-4 w-full bg-accent hover:bg-rose-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
                      >
                          {grading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                          {grading ? 'Grading...' : 'Submit Answer'}
                      </button>
                  </div>
              )}
          </div>
      )}
    </div>
  );
};

export default ExaminerMode;