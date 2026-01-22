import React, { useState } from 'react';
import { UserProfile, ClassLevel } from '../types';
import { StorageService } from '../services/storageService';
import { GraduationCap, ArrowRight } from 'lucide-react';

interface Props {
  onComplete: (user: UserProfile) => void;
}

const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [classLevel, setClassLevel] = useState<ClassLevel>('12');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    const user: UserProfile = {
      name: name.trim(),
      classLevel,
      joinedDate: new Date().toISOString()
    };
    StorageService.saveUser(user);
    onComplete(user);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/20 rounded-full filter blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/20 rounded-full filter blur-3xl translate-x-1/2 translate-y-1/2" />

      <div className="w-full max-w-md bg-surface/50 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/20 rounded-2xl mb-4 text-primary">
            <GraduationCap size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to ScholarFlow</h1>
          <p className="text-slate-400">Your intelligent study companion.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">What's your name?</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="Enter your name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">Select your class</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setClassLevel('11')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  classLevel === '11'
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-600'
                }`}
              >
                <span className="text-xl font-bold">Class 11</span>
              </button>
              <button
                type="button"
                onClick={() => setClassLevel('12')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  classLevel === '12'
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-600'
                }`}
              >
                <span className="text-xl font-bold">Class 12</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-primary hover:bg-indigo-600 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-indigo-500/25"
          >
            Start Learning <ArrowRight size={20} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default Onboarding;
