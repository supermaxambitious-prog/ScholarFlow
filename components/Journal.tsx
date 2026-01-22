import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storageService';
import { JournalEntry } from '../types';
import { BookMarked, Save, Plus } from 'lucide-react';
import { format } from 'date-fns';

const Journal: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [currentContent, setCurrentContent] = useState('');
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);

  useEffect(() => {
    setEntries(StorageService.getJournal());
  }, []);

  const saveEntry = () => {
    if (!currentContent.trim()) return;
    
    const newEntry: JournalEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        content: currentContent
    };
    
    StorageService.addJournalEntry(newEntry);
    setEntries([newEntry, ...entries]);
    setCurrentContent('');
    alert('Journal entry saved!');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
      {/* Entries List */}
      <div className="bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 bg-slate-900/50 border-b border-white/5 flex justify-between items-center">
              <h3 className="font-bold">Your Journal</h3>
              <button 
                onClick={() => setViewingEntry(null)} 
                className="p-2 bg-primary/20 hover:bg-primary/30 text-primary rounded-lg transition-colors"
              >
                  <Plus size={18} />
              </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {entries.map(entry => (
                  <button
                    key={entry.id}
                    onClick={() => setViewingEntry(entry)}
                    className="w-full text-left p-4 bg-slate-900/30 hover:bg-slate-800 rounded-xl transition-colors border border-transparent hover:border-slate-700"
                  >
                      <div className="text-sm font-bold text-slate-300 mb-1">
                          {format(new Date(entry.date), 'MMMM d, yyyy')}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                          {entry.content}
                      </div>
                  </button>
              ))}
          </div>
      </div>

      {/* Editor/Viewer */}
      <div className="lg:col-span-2 bg-surface border border-white/5 rounded-2xl flex flex-col p-6">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                  <BookMarked className="text-pink-500" />
                  {viewingEntry ? format(new Date(viewingEntry.date), 'MMMM d, yyyy') : "Today's Thought"}
              </h2>
              {!viewingEntry && (
                  <button 
                    onClick={saveEntry}
                    disabled={!currentContent.trim()}
                    className="flex items-center gap-2 px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                      <Save size={18} /> Save
                  </button>
              )}
          </div>
          
          {viewingEntry ? (
              <div className="flex-1 bg-slate-900/30 rounded-xl p-6 text-slate-200 whitespace-pre-wrap leading-relaxed overflow-y-auto">
                  {viewingEntry.content}
              </div>
          ) : (
              <textarea 
                value={currentContent}
                onChange={(e) => setCurrentContent(e.target.value)}
                placeholder="Write your thoughts, goals, or reflections for today..."
                className="flex-1 bg-slate-900/50 border border-slate-700 rounded-xl p-6 text-white resize-none focus:outline-none focus:border-pink-500/50 transition-colors leading-relaxed"
              />
          )}
      </div>
    </div>
  );
};

export default Journal;
