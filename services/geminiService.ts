import { GoogleGenAI, Type } from "@google/genai";
import { QuizQuestion, ExaminerFeedback, Topic } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const MODEL_TEXT = 'gemini-3-flash-preview';

export const GeminiService = {
  getSyllabus: async (classLevel: string, subject: string): Promise<string[]> => {
    try {
      const prompt = `List the chapter names for Class ${classLevel} ${subject} based on the latest Indian curriculum (CBSE/ISC). Return ONLY a JSON array of strings. Do not add markdown code blocks.`;
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
            }
        }
      });
      const text = response.text;
      if (!text) return [];
      return JSON.parse(text);
    } catch (e) {
      console.error("Error fetching syllabus:", e);
      return ["Chapter 1: Basics", "Chapter 2: Intermediate", "Chapter 3: Advanced"]; // Fallback
    }
  },

  getChapterTopics: async (classLevel: string, subject: string, chapter: string): Promise<Topic[]> => {
      try {
          const prompt = `List the detailed topics and sub-topics for Class ${classLevel} ${subject} Chapter: "${chapter}". Return a JSON array of strings. Keep topics concise.`;
          const response = await ai.models.generateContent({
              model: MODEL_TEXT,
              contents: prompt,
              config: {
                  responseMimeType: "application/json",
                  responseSchema: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                  }
              }
          });
          const text = response.text;
          if (!text) return [];
          const topicNames: string[] = JSON.parse(text);
          return topicNames.map((name, index) => ({
              id: `${Date.now()}-${index}`,
              name: name,
              completed: false
          }));
      } catch (e) {
          console.error("Error fetching topics", e);
          return [{id: '1', name: 'Introduction', completed: false}];
      }
  },

  generateNotes: async (subject: string, chapter: string, classLevel: string): Promise<string> => {
    try {
      const prompt = `Act as a Senior Expert Professor and Textbook Author for Class ${classLevel} ${subject}.
      Create THE ULTIMATE, EXTREMELY DETAILED, and EXHAUSTIVE study notes for the Chapter: "${chapter}".
      
      GOAL: Provide a complete textbook-level coverage. Ensure NO sub-topic, derivation, small detail, assumption, or exception is missed. The content must be massive and dense.
      
      RULES FOR FORMATTING:
      1. Use strictly Markdown.
      2. **IMPORTANT**: Do NOT start with the Chapter Name as a main heading. Start directly with the first section (e.g., "1. Introduction").
      3. **NO LaTeX**: Do NOT use LaTeX syntax (like \\frac, \\int, $...$). Use standard Unicode characters for math (e.g., θ, π, √, ×, ÷, →, ≈, ∫, ∑, °, ², ³, α, β, Δ, Ω, μ).
      4. **Math/Formulas**: Write complex formulas in clean, readable text format (e.g., "Force = G * (m1 * m2) / r^2").
      5. **Tables**: Use Markdown tables for ALL comparisons, units, dimensions, and property lists.
      6. **Visuals & Graphs**: ALWAYS include **Mermaid.js** code blocks (start with \`\`\`mermaid).
         - For Concept Maps/Processes: Use Flowcharts (\`graph TD\`).
         - **CRITICAL MERMAID RULE**: 
            - **Use Alphanumeric IDs**: Always define nodes with an ID followed by the label in brackets and quotes.
              - CORRECT: A["Concept"] --> B["Detail"]
              - INCORRECT: "Concept" --> "Detail" (This causes parse errors)
            - Do NOT use the pipe character '|' or '||' inside node labels (e.g., [A || B] is FORBIDDEN). Use words like "parallel" or "or" instead.
            - Do NOT use parentheses '()' inside node labels unless strictly necessary.
         - For Trends/Graphs (e.g., Velocity-Time, Stress-Strain): Use \`xychart-beta\`.
           **STRICT SYNTAX for xychart-beta**:
           \`\`\`mermaid
           xychart-beta
             title "Graph Title"
             x-axis [0, 10, 20, 30]
             y-axis "Y Axis Label" 0 --> 100
             line [10, 45, 80, 25]
           \`\`\`
           (IMPORTANT: Do NOT add labels, comments, or text like "-- label" inside the data array or at the end of the line/bar command. Keep arrays clean.)
      
      STRUCTURE & DEPTH (Cover every single point in the syllabus):
      - **1. Introduction & Concept Map**: Define terms precisely. High-level mermaid map.
      - **2. Comprehensive Theory**: Break down every concept. Include step-by-step text-based derivations where applicable. Explain 'Why' and 'How'. Expand heavily on each point.
      - **3. Detailed Analysis**: Discuss properties, characteristics, factors affecting, and underlying principles.
      - **4. Special Cases & Exceptions**: Highlight nuances often asked in competitive exams.
      - **5. Comparison Tables**: Compare related concepts (e.g., Isothermal vs Adiabatic).
      - **6. Visual Graphs**: Use Mermaid xychart-beta to show relationships (e.g., y vs x plots).
      - **7. Key Formulas**: A consolidated list of formulas with unit specifications.
      - **8. Solved Examples**: 3-4 complex examples with step-by-step solutions.
      - **9. Summary & Mnemonics**: Quick recap.
      
      Make the content extensive, academic, and student-friendly.`;
      
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: prompt,
      });
      return response.text || "Failed to generate notes.";
    } catch (e) {
      console.error("Notes error:", e);
      return "An error occurred while generating notes.";
    }
  },

  generateQuiz: async (subject: string, chapter: string, level: 'moderate' | 'difficult', count: number): Promise<QuizQuestion[]> => {
    try {
      const prompt = `Generate a JSON quiz with exactly ${count} multiple choice questions for ${subject} chapter "${chapter}" at a ${level} level. 
      The output must be a valid JSON object with a key "questions" containing an array of objects.
      Each object must have:
      - "question": string
      - "options": array of 4 strings
      - "correctAnswerIndex": integer (0-3)
      - "explanation": string`;
      
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    questions: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                question: { type: Type.STRING },
                                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                correctAnswerIndex: { type: Type.INTEGER },
                                explanation: { type: Type.STRING }
                            },
                            required: ["question", "options", "correctAnswerIndex", "explanation"]
                        }
                    }
                }
            }
        }
      });
      
      const text = response.text || '{}';
      const jsonStr = text.replace(/```json\n?|\n?```/g, ''); 
      const data = JSON.parse(jsonStr);
      return data.questions || [];
    } catch (e) {
      console.error("Quiz error:", e);
      return [];
    }
  },

  getQuizFeedback: async (subject: string, chapter: string, score: number, total: number, difficulty: string): Promise<string> => {
      try {
          const percentage = Math.round((score / total) * 100);
          const prompt = `Act as an experienced, encouraging personal tutor for Class 11/12 students.
          A student just completed a ${difficulty} level quiz on ${subject}, Chapter: "${chapter}".
          Score: ${score}/${total} (${percentage}%).
          
          Provide specific, actionable feedback (max 3 sentences).
          - If score < 60%: Be supportive. Suggest they review the core concepts of "${chapter}" before trying again. Mention specific common pitfalls in this topic if possible.
          - If score 60-85%: Good job. Encourage them to focus on the questions they got wrong to close the gap.
          - If score > 85%: Excellent work! Suggest they try 'Difficult' level questions or move to the next chapter to maintain momentum.
          
          Tone: Personal, relevant, and motivating. addressing the student directly.`;
          
          const response = await ai.models.generateContent({
              model: MODEL_TEXT,
              contents: prompt
          });
          return response.text || "Great job completing the quiz!";
      } catch {
          return "Good effort! Keep practicing to improve your score.";
      }
  },

  examineAnswer: async (question: string, userAnswer: string, subject: string): Promise<ExaminerFeedback> => {
    try {
      const prompt = `You are a strict examiner for ${subject}. The question was: "${question}". The student's answer was: "${userAnswer}".
      Grade this out of 5. Provide feedback and improvement tips.
      Return JSON with keys: "score" (integer 0-5), "feedback" (string), "improvementTips" (array of strings).`;
      
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    score: { type: Type.INTEGER },
                    feedback: { type: Type.STRING },
                    improvementTips: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
            }
        }
      });
      
      return JSON.parse(response.text || '{}');
    } catch (e) {
      console.error("Examiner error:", e);
      return { score: 0, feedback: "Error grading.", improvementTips: [] };
    }
  },

  generateSubjectiveQuestion: async (subject: string, classLevel: string): Promise<string> => {
    try {
      const prompt = `Ask a conceptual subjective question for Class ${classLevel} ${subject}. Just the question text.`;
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: prompt
      });
      return response.text || "Explain the core concept of this subject.";
    } catch (e) {
      return "Explain the importance of this subject.";
    }
  },

  chatWithMentor: async (persona: string, message: string, history: {role: string, parts: {text: string}[]}[]): Promise<string> => {
      try {
        const chat = ai.chats.create({
            model: MODEL_TEXT,
            history: history,
            config: {
                systemInstruction: `You are a ${persona}. Be helpful, encouraging, and concise.`
            }
        });
        const result = await chat.sendMessage({ message });
        return result.text || "";
      } catch(e) {
          console.error(e);
          return "I am having trouble connecting right now.";
      }
  },

  getMotivationalQuote: async (): Promise<string> => {
      try {
          const response = await ai.models.generateContent({
              model: MODEL_TEXT,
              contents: "Give me a unique, powerful, short motivational quote for a student preparing for exams. No attribution needed, just the text."
          });
          return response.text || "Believe you can and you're halfway there.";
      } catch {
          return "Success is not final, failure is not fatal: it is the courage to continue that counts.";
      }
  }
};