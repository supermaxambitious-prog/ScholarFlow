import React, { useState, useEffect, useRef } from 'react';
import { Subject, ClassLevel } from '../types';
import { GeminiService } from '../services/geminiService';
import { StorageService } from '../services/storageService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import mermaid from 'mermaid';
import { ChevronRight, FileText, Loader2, Book, Download, ChevronDown } from 'lucide-react';

interface Props {
  classLevel: ClassLevel;
}

const subjects: Subject[] = ['Physics', 'Chemistry', 'Maths', 'English', 'Economics', 'Computer Science'];

// Mermaid Component for ReactMarkdown
const MermaidDiagram = ({ code }: { code: string }) => {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(false);
  const id = useRef(`mermaid-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    const render = async () => {
      try {
        // Reset check
        if (!code) return;
        // Fix common AI mistakes in Mermaid code before rendering
        // Replace "||" with "parallel" if found, as it breaks the parser
        const cleanCode = code.replace(/\|\|/g, 'parallel');
        
        const { svg } = await mermaid.render(id.current, cleanCode);
        setSvg(svg);
        setError(false);
      } catch (e) {
        console.error("Mermaid render error:", e);
        setError(true);
      }
    };
    render();
  }, [code]);

  if (error) return <div className="text-red-400 text-xs p-2 border border-red-500/20 rounded">Failed to render diagram. Raw code issue.</div>;
  return <div className="my-6 flex justify-center" dangerouslySetInnerHTML={{ __html: svg }} />;
};

const SyllabusNotes: React.FC<Props> = ({ classLevel }) => {
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [chapters, setChapters] = useState<string[]>([]);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [generatingNotes, setGeneratingNotes] = useState(false);

  useEffect(() => {
    setChapters([]);
    setSelectedChapter(null);
    setNotes(null);
    // Initialize mermaid
    mermaid.initialize({ 
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'loose'
    });
  }, [classLevel, selectedSubject]);

  const loadChapters = async (subject: Subject) => {
    setSelectedSubject(subject);
    setLoadingChapters(true);
    
    // Check cache first
    const cached = StorageService.getCachedSyllabus(classLevel, subject);
    if (cached) {
        setChapters(cached);
        setLoadingChapters(false);
        return;
    }

    // Fetch from Gemini
    const fetchedChapters = await GeminiService.getSyllabus(classLevel, subject);
    StorageService.cacheSyllabus(classLevel, subject, fetchedChapters);
    setChapters(fetchedChapters);
    setLoadingChapters(false);
  };

  const handleGenerateNotes = async (chapter: string) => {
    setSelectedChapter(chapter);
    setGeneratingNotes(true);
    setNotes(null); // Clear previous
    const generated = await GeminiService.generateNotes(selectedSubject!, chapter, classLevel);
    setNotes(generated);
    setGeneratingNotes(false);
  };

  const cleanLatex = (text: string) => {
    if (!text) return "";
    return text
        // Clean LaTeX but preserve Markdown (especially tables and bold)
        .replace(/\$\$(.*?)\$\$/g, '$1') 
        .replace(/\$(.*?)\$/g, '$1')     
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
        .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
        .replace(/\\times/g, '×')
        .replace(/\\cdot/g, '·')
        .replace(/\\rightarrow/g, '→')
        .replace(/\\theta/g, 'θ')
        .replace(/\\pi/g, 'π')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\infty/g, '∞')
        .replace(/\\approx/g, '≈')
        .replace(/\\int/g, '∫')
        .replace(/\\sum/g, '∑')
        .replace(/\^\{([^}]*)\}/g, '^$1')
        .replace(/_\{([^}]*)\}/g, '_$1');
        // Removed global backslash removal to preserve escapes in mermaid/markdown
  };

  const handleSavePDF = () => {
    if (!notes || !selectedChapter) return;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
        // Use the rendered HTML content from the DOM
        const contentEl = document.getElementById('markdown-content');
        let renderedHtml = contentEl ? contentEl.innerHTML : '';
        
        // Remove the first h1 if it exists to avoid duplication with the template header
        renderedHtml = renderedHtml.replace(/^\s*<h1[^>]*>.*?<\/h1>/i, '');

        printWindow.document.write(`
            <html>
                <head>
                    <title>${selectedChapter} - Notes</title>
                    <style>
                        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1a1a1a; line-height: 1.6; }
                        h1 { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; text-align: center; font-size: 2.2em; }
                        h2, h3 { color: #2c3e50; margin-top: 25px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
                        p { margin-bottom: 10px; text-align: justify; }
                        ul, ol { margin-bottom: 20px; padding-left: 20px; }
                        li { margin-bottom: 5px; }
                        
                        /* Table Styling for Print */
                        table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 0.9em; page-break-inside: avoid; }
                        th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                        th { background-color: #f2f2f2; color: #333; font-weight: bold; }
                        tr:nth-child(even) { background-color: #f9f9f9; }

                        /* Mermaid/SVG Styling for Print - Force High Contrast */
                        svg { max-width: 100%; height: auto; display: block; margin: 20px auto; }
                        
                        /* Force black lines for charts */
                        svg path, svg line, svg polyline { 
                            stroke: #000000 !important; 
                            stroke-width: 2px !important;
                            stroke-opacity: 1 !important;
                        }
                        
                        /* Force black text */
                        svg text, svg tspan { 
                            fill: #000000 !important; 
                            stroke: none !important;
                        }

                        /* Ensure markers (arrowheads) are black */
                        svg marker path {
                            fill: #000000 !important;
                            stroke: none !important;
                        }

                        /* Borders for bars/rects */
                        svg rect {
                            stroke: #000000 !important;
                            /* We generally want to keep fill if it exists, but ensure stroke is visible */
                        }

                        /* Specific override for xychart lines to be very distinct */
                        .mermaid .line {
                            stroke: #000000 !important;
                            stroke-width: 2.5px !important;
                        }

                        .header { text-align: center; margin-bottom: 40px; color: #666; font-size: 0.9em; border-bottom: 1px solid #eee; padding-bottom: 20px; }
                        strong { color: #000; font-weight: 700; }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h2>${selectedSubject}</h2>
                        <p>Class ${classLevel} • ScholarFlow Notes</p>
                        <small>Generated on ${new Date().toLocaleDateString()}</small>
                    </div>
                    <h1>${selectedChapter}</h1>
                    <div id="content">${renderedHtml}</div>
                    <script>
                        window.onload = function() { window.print(); }
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
      {/* Subjects List */}
      <div className="lg:col-span-3 bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col">
        <div className="p-4 bg-slate-900/50 border-b border-white/5">
          <h2 className="font-bold text-lg">Subjects</h2>
        </div>
        <div className="overflow-y-auto flex-1 p-2 space-y-1">
          {subjects.map(sub => (
            <button
              key={sub}
              onClick={() => loadChapters(sub)}
              className={`w-full text-left px-4 py-3 rounded-xl flex items-center justify-between transition-colors ${
                selectedSubject === sub 
                  ? 'bg-primary/20 text-white' 
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <span>{sub}</span>
              {selectedSubject === sub && <ChevronRight size={16} />}
            </button>
          ))}
        </div>
      </div>

      {/* Chapters List */}
      <div className="lg:col-span-3 bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col">
        <div className="p-4 bg-slate-900/50 border-b border-white/5">
          <h2 className="font-bold text-lg">
            {selectedSubject ? `${selectedSubject} Syllabus` : 'Select a Subject'}
          </h2>
        </div>
        <div className="overflow-y-auto flex-1 p-2">
            {!selectedSubject && (
                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                    <Book size={48} className="mb-4 opacity-50" />
                    <p>Select a subject to view chapters</p>
                </div>
            )}
            {loadingChapters && (
                <div className="h-full flex items-center justify-center text-primary">
                    <Loader2 className="animate-spin" size={32} />
                </div>
            )}
            {selectedSubject && !loadingChapters && chapters.map((chapter, idx) => (
                 <button
                 key={idx}
                 onClick={() => handleGenerateNotes(chapter)}
                 className={`w-full text-left px-4 py-3 rounded-xl mb-1 border border-transparent transition-all ${
                   selectedChapter === chapter 
                     ? 'bg-slate-700 border-slate-600 text-white' 
                     : 'text-slate-300 hover:bg-slate-800'
                 }`}
               >
                 <div className="flex items-center gap-3">
                     <div className={`w-2 h-2 rounded-full ${selectedChapter === chapter ? 'bg-secondary' : 'bg-slate-600'}`}></div>
                     <span className="text-sm">{chapter}</span>
                 </div>
               </button>
            ))}
        </div>
      </div>

      {/* Notes View */}
      <div className="lg:col-span-6 bg-surface border border-white/5 rounded-2xl overflow-hidden flex flex-col relative">
         <div className="p-4 bg-slate-900/50 border-b border-white/5 flex justify-between items-center">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <FileText size={20} className="text-primary" />
            Instant Notes
          </h2>
          {notes && (
              <button 
                onClick={handleSavePDF}
                className="text-xs flex items-center gap-1 bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg transition-colors"
              >
                  <Download size={14} /> Save as PDF
              </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-6 bg-slate-900/30">
            {!selectedChapter && (
                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                    <p>Select a chapter to generate notes instantly</p>
                </div>
            )}
            {generatingNotes && (
                 <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <Loader2 className="animate-spin mb-4 text-primary" size={48} />
                    <p>Gemini is crafting detailed notes for you...</p>
                </div>
            )}
            {notes && !generatingNotes && (
                <div className="prose prose-invert prose-sm max-w-none" id="markdown-content">
                    {/* Render cleaned markdown with GFM (Tables) support */}
                    <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                            code({node, inline, className, children, ...props}) {
                                const match = /language-(\w+)/.exec(className || '')
                                return !inline && match && match[1] === 'mermaid' ? (
                                    <MermaidDiagram code={String(children).replace(/\n$/, '')} />
                                ) : (
                                    <code className={className} {...props}>
                                        {children}
                                    </code>
                                )
                            },
                            table: ({node, ...props}) => <table className="w-full text-left border-collapse my-4" {...props} />,
                            th: ({node, ...props}) => <th className="border border-slate-600 p-2 bg-slate-800 text-slate-200" {...props} />,
                            td: ({node, ...props}) => <td className="border border-slate-700 p-2" {...props} />
                        }}
                    >
                        {cleanLatex(notes)}
                    </ReactMarkdown>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default SyllabusNotes;