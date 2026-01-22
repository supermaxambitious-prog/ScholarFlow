import React, { useState, useRef, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';
import { Send, User, Bot, Sparkles } from 'lucide-react';

const PERSONAS = [
  { id: 'physics', name: 'Physics Prof.', desc: 'Expert in Mechanics & Quantum' },
  { id: 'maths', name: 'Maths Wizard', desc: 'Solves Calculus in sleep' },
  { id: 'chemistry', name: 'Chemistry Guide', desc: 'Master of Reactions' },
  { id: 'motivation', name: 'Life Coach', desc: 'Keeps you motivated' },
];

const Mentors: React.FC = () => {
  const [activePersona, setActivePersona] = useState(PERSONAS[3]);
  const [messages, setMessages] = useState<{role: 'user'|'model', text: string}[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    // Prepare history for API
    const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
    }));

    const response = await GeminiService.chatWithMentor(activePersona.name, userMsg, history);
    
    setMessages(prev => [...prev, { role: 'model', text: response }]);
    setLoading(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8rem)]">
      {/* Sidebar List */}
      <div className="bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 bg-slate-900/50 border-b border-white/5">
              <h3 className="font-bold">Select Mentor</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {PERSONAS.map(p => (
                  <button
                    key={p.id}
                    onClick={() => { setActivePersona(p); setMessages([]); }}
                    className={`w-full text-left p-3 rounded-xl flex items-center gap-3 transition-colors ${
                        activePersona.id === p.id 
                            ? 'bg-primary/20 border border-primary/20' 
                            : 'hover:bg-slate-800 border border-transparent'
                    }`}
                  >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${activePersona.id === p.id ? 'bg-primary text-white' : 'bg-slate-700 text-slate-400'}`}>
                          {p.id === 'motivation' ? <Sparkles size={20} /> : <Bot size={20} />}
                      </div>
                      <div>
                          <div className={`font-medium ${activePersona.id === p.id ? 'text-white' : 'text-slate-300'}`}>{p.name}</div>
                          <div className="text-xs text-slate-500">{p.desc}</div>
                      </div>
                  </button>
              ))}
          </div>
      </div>

      {/* Chat Area */}
      <div className="lg:col-span-3 bg-surface border border-white/5 rounded-2xl flex flex-col overflow-hidden">
          <div className="p-4 bg-slate-900/50 border-b border-white/5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                  {activePersona.id === 'motivation' ? <Sparkles size={20} /> : <Bot size={20} />}
              </div>
              <div>
                  <h3 className="font-bold">{activePersona.name}</h3>
                  <p className="text-xs text-slate-400">Online • AI Mentor</p>
              </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/30">
              {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm">
                      <p>Start a conversation with {activePersona.name}.</p>
                      <p>Ask doubts, get tips, or just chat!</p>
                  </div>
              )}
              {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] p-4 rounded-2xl ${
                          msg.role === 'user' 
                            ? 'bg-primary text-white rounded-br-none' 
                            : 'bg-slate-800 text-slate-200 rounded-bl-none'
                      }`}>
                          {msg.text}
                      </div>
                  </div>
              ))}
              {loading && (
                  <div className="flex justify-start">
                      <div className="bg-slate-800 px-4 py-3 rounded-2xl rounded-bl-none flex gap-1">
                          <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></span>
                          <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-75"></span>
                          <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-150"></span>
                      </div>
                  </div>
              )}
              <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-surface border-t border-white/5">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="flex gap-2"
              >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:border-primary text-white"
                  />
                  <button 
                    type="submit"
                    disabled={!input.trim() || loading}
                    className="bg-primary hover:bg-indigo-600 disabled:bg-slate-800 disabled:text-slate-500 text-white p-3 rounded-xl transition-colors"
                  >
                      <Send size={20} />
                  </button>
              </form>
          </div>
      </div>
    </div>
  );
};

export default Mentors;