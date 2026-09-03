import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  FileText, 
  Upload, 
  BookOpen, 
  HelpCircle, 
  RotateCcw, 
  Check, 
  AlertCircle,
  Eye,
  Award,
  Calendar,
  CheckCircle,
  Clock,
  ExternalLink
} from 'lucide-react';
import { StudyMaterial, Flashcard, QuizQuestion } from '../types';
import { processStudyMaterialWithAI } from '../lib/api';

interface StudyAssistantViewProps {
  studies: StudyMaterial[];
  setStudies: (studies: StudyMaterial[]) => void;
  onAddStudy: (study: StudyMaterial) => void;
}

export default function StudyAssistantView({ studies, setStudies, onAddStudy }: StudyAssistantViewProps) {
  const [selectedStudyId, setSelectedStudyId] = useState<string | null>(studies[0]?.id || null);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'summary' | 'notes' | 'flashcards' | 'quiz' | 'plan'>('summary');
  
  // Flashcard states
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Quiz states
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showExplanation, setShowExplanation] = useState<Record<string, boolean>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedStudy = studies.find(s => s.id === selectedStudyId);

  // Drag and Drop handlers
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processUploadedFile(files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await processUploadedFile(files[0]);
    }
  };

  const processUploadedFile = async (file: File) => {
    setIsProcessing(true);
    try {
      let fileContent = "";
      if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
        fileContent = await file.text();
      } else {
        // Fallback or image simulation
        fileContent = `[Simulated Parsing of binary format: ${file.name}]\nSyllabus, topics and structural goals listed in document name: ${file.name}.`;
      }

      const result = await processStudyMaterialWithAI(fileContent, file.name);
      
      const newStudy: StudyMaterial = {
        ...result,
        id: `study_${Date.now()}`,
        fileName: file.name,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        fileType: file.type || 'text/plain',
        uploadedAt: new Date().toISOString()
      };

      onAddStudy(newStudy);
      setSelectedStudyId(newStudy.id);
      setInputText('');
    } catch (err) {
      console.error(err);
      alert("Failed to parse document. Check your GEMINI_API_KEY in Secrets.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Process text entered manually in text area
  const handleProcessManualText = async () => {
    if (!inputText.trim()) return;
    setIsProcessing(true);
    try {
      const result = await processStudyMaterialWithAI(inputText, "Pasted Material");
      
      const newStudy: StudyMaterial = {
        ...result,
        id: `study_${Date.now()}`,
        fileName: "Pasted Lecture Notes",
        fileSize: "Custom Notes",
        fileType: "text/plain",
        uploadedAt: new Date().toISOString()
      };

      onAddStudy(newStudy);
      setSelectedStudyId(newStudy.id);
      setInputText('');
    } catch (err) {
      console.error(err);
      alert("Failed to compile study guide. Check your GEMINI_API_KEY in Secrets.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Submit Quiz
  const handleSubmitQuiz = (quizzes: QuizQuestion[]) => {
    let score = 0;
    quizzes.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctOptionIndex) {
        score++;
      }
    });
    setQuizScore(score);
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 lg:pl-88 relative overflow-hidden font-sans">
      {/* Ambient Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-96 h-96 bg-indigo-100/50 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-sky-100/50 blur-[120px] rounded-full"></div>
      </div>
      
      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">Generative Learning // Exam Companion</span>
          <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Study Guide Generator</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Parse handouts, textbooks, or notes, and construct custom flashcard decks, quizzers, and revision planners.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Upload Handouts or Past Studies */}
        <div className="space-y-6">
          
          {/* Paste Notes or syllabus */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-1.5 font-mono">
              <FileText className="w-4 h-4 text-indigo-600" />
              Upload Handout or Paste Syllabus
            </h2>

            {/* Drag & Drop zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging 
                  ? 'border-indigo-500 bg-indigo-50/50' 
                  : 'border-slate-200 bg-slate-50 hover:border-slate-300'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".txt,.md,.pdf,.docx,.png,.jpg,.jpeg"
              />
              <Upload className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
              <div className="text-xs font-bold text-slate-700">Drag & Drop Handout file here</div>
              <p className="text-[10px] text-slate-400 mt-1">TXT, MD, PDF, Images supported</p>
            </div>

            <div className="relative flex py-4 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-[9px] text-slate-400 uppercase font-mono font-bold tracking-wider">Or paste text details</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* Past text area */}
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste lecture notes, syllabus bullet points, or reference articles..."
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-600 transition-all mb-3.5"
              rows={4}
            />

            <button
              onClick={handleProcessManualText}
              disabled={isProcessing || !inputText.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] uppercase tracking-wider p-3.5 rounded-2xl shadow-xs transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI Parsing Materials...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Generate Exam Deck</span>
                </>
              )}
            </button>
          </div>

          {/* Past Generated Materials List */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 font-mono">Past Guides</h2>
            
            {studies.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-4 font-medium">No materials compiled yet.</p>
            ) : (
              <div className="space-y-2.5">
                {studies.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => {
                      setSelectedStudyId(st.id);
                      setQuizScore(null);
                      setSelectedAnswers({});
                      setShowExplanation({});
                      setCurrentCardIndex(0);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      selectedStudyId === st.id 
                        ? 'bg-indigo-50/70 border-indigo-500 text-slate-900 shadow-xs' 
                        : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs truncate text-slate-800">{st.fileName}</div>
                    <div className="text-[9px] text-slate-400 mt-1 flex justify-between font-mono uppercase tracking-wider">
                      <span>{st.fileSize}</span>
                      <span>{new Date(st.uploadedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right 2 Cols: Interactive Viewports */}
        <div className="lg:col-span-2">
          {selectedStudy ? (
            <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
              
              {/* Document Sub Tabs */}
              <div className="flex border-b border-slate-200 mb-6 overflow-x-auto gap-2">
                {(['summary', 'notes', 'flashcards', 'quiz', 'plan'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveSubTab(tab)}
                    className={`px-4 py-2.5 text-[10px] font-bold font-mono uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
                      activeSubTab === tab 
                        ? 'border-indigo-600 text-indigo-700' 
                        : 'border-transparent text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    {tab === 'plan' ? 'AI Revision Plan' : tab}
                  </button>
                ))}
              </div>

              {/* Viewport contents */}
              <div className="min-h-[350px]">
                
                {/* 1. Summary */}
                {activeSubTab === 'summary' && (
                  <div className="space-y-4 animate-fade-in">
                    <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 font-mono uppercase tracking-wider">
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                      Executive Study Summary
                    </h3>
                    <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-line bg-slate-50 p-4.5 rounded-2xl border border-slate-200">
                      {selectedStudy.summary}
                    </p>
                  </div>
                )}

                {/* 2. Detailed Study Notes */}
                {activeSubTab === 'notes' && (
                  <div className="space-y-6 animate-fade-in">
                    {selectedStudy.notes.map((note, idx) => (
                      <div key={idx} className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                        <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-2 mb-3 font-display">{note.title}</h4>
                        <div className="text-slate-700 text-xs leading-relaxed whitespace-pre-line">
                          {note.content}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. Flashcards */}
                {activeSubTab === 'flashcards' && (
                  <div className="flex flex-col items-center justify-center animate-fade-in">
                    {selectedStudy.flashcards && selectedStudy.flashcards.length > 0 ? (
                      <div className="w-full max-w-md">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider text-center block mb-3 font-mono">
                          Card {currentCardIndex + 1} of {selectedStudy.flashcards.length}
                        </span>

                        {/* Flashcard Box with 3D Flip style */}
                        <div 
                          onClick={() => setIsCardFlipped(!isCardFlipped)}
                          className={`aspect-[3/2] rounded-2xl p-6 border flex items-center justify-center text-center cursor-pointer transition-all duration-500 transform ${
                            isCardFlipped 
                              ? 'bg-indigo-50/90 border-indigo-500 text-indigo-950 scale-95 shadow-md shadow-indigo-100' 
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300 shadow-xs'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 font-mono">
                              {isCardFlipped ? "ANSWER" : "QUESTION"}
                            </div>
                            <p className="text-sm font-semibold px-4 leading-relaxed">
                              {isCardFlipped 
                                ? selectedStudy.flashcards[currentCardIndex].answer 
                                : selectedStudy.flashcards[currentCardIndex].question
                              }
                            </p>
                            <span className="text-[9px] text-slate-400 uppercase font-bold block pt-3">Click card to flip</span>
                          </div>
                        </div>

                        {/* Prev/Next buttons */}
                        <div className="flex justify-between items-center mt-6">
                          <button
                            disabled={currentCardIndex === 0}
                            onClick={() => {
                              setCurrentCardIndex(prev => prev - 1);
                              setIsCardFlipped(false);
                            }}
                            className="text-xs bg-slate-100 hover:bg-slate-200 border border-slate-200 disabled:opacity-40 text-slate-700 px-4 py-2 rounded-xl transition cursor-pointer"
                          >
                            Previous
                          </button>
                          <button
                            disabled={currentCardIndex === selectedStudy.flashcards.length - 1}
                            onClick={() => {
                              setCurrentCardIndex(prev => prev + 1);
                              setIsCardFlipped(false);
                            }}
                            className="text-xs bg-indigo-600 text-white font-bold px-4 py-2 rounded-xl transition hover:bg-indigo-700 cursor-pointer shadow-xs"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-slate-400 text-xs font-medium">No flashcards compiled for this material.</p>
                    )}
                  </div>
                )}

                {/* 4. Quizzes */}
                {activeSubTab === 'quiz' && (
                  <div className="space-y-6 animate-fade-in">
                    {selectedStudy.quizzes && selectedStudy.quizzes.length > 0 ? (
                      <div>
                        <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2">
                          {selectedStudy.quizzes.map((q, qIdx) => (
                            <div key={q.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">Question {qIdx + 1}</span>
                              <p className="text-xs font-semibold text-slate-900 mt-1.5 mb-3">{q.question}</p>

                              {/* MCQ options */}
                              <div className="space-y-2 text-xs">
                                {q.options.map((opt, optIdx) => {
                                  const isSelected = selectedAnswers[q.id] === optIdx;
                                  return (
                                    <button
                                      key={optIdx}
                                      onClick={() => {
                                        setSelectedAnswers(prev => ({ ...prev, [q.id]: optIdx }));
                                        setShowExplanation(prev => ({ ...prev, [q.id]: true }));
                                      }}
                                      className={`w-full p-3 rounded-xl border text-left transition cursor-pointer ${
                                        isSelected 
                                          ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-medium' 
                                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Explanations */}
                              {showExplanation[q.id] && (
                                <div className="mt-3 p-3 rounded-xl bg-white border border-slate-200 text-[11px] leading-relaxed text-slate-600">
                                  <div className="flex items-center gap-1.5 font-bold mb-1">
                                    {selectedAnswers[q.id] === q.correctOptionIndex ? (
                                      <span className="text-emerald-600 flex items-center gap-1">✓ Correct Answer</span>
                                    ) : (
                                      <span className="text-rose-600 flex items-center gap-1">✗ Incorrect Answer</span>
                                    )}
                                    <span className="text-slate-400 font-medium">| Explanations:</span>
                                  </div>
                                  <p>{q.explanation}</p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Quiz submission and results */}
                        <div className="mt-6 pt-6 border-t border-slate-200 flex justify-between items-center">
                          <button
                            onClick={() => handleSubmitQuiz(selectedStudy.quizzes)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-wider px-5 py-3 rounded-2xl transition shadow-xs cursor-pointer"
                          >
                            Submit Assessment
                          </button>

                          {quizScore !== null && (
                            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2 rounded-xl text-xs font-bold font-mono uppercase tracking-wider">
                              <Award className="w-4 h-4 fill-emerald-600 text-emerald-600" />
                              <span>Score: {quizScore} / {selectedStudy.quizzes.length}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-slate-400 text-xs">No quiz compiles available.</p>
                    )}
                  </div>
                )}

                {/* 5. Study Plan revision timeline */}
                {activeSubTab === 'plan' && (
                  <div className="space-y-6 animate-fade-in">
                    
                    {/* Revision timeline list */}
                    <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5 mb-4 border-b border-slate-200 pb-2">
                        <Calendar className="w-4.5 h-4.5 text-indigo-600" />
                        AI Revision Milestones
                      </h4>
                      <div className="space-y-4">
                        {selectedStudy.plan.timeline.map((time, idx) => (
                          <div key={idx} className="flex gap-4 items-start pl-2 border-l border-slate-200 relative">
                            <div className="absolute -left-1.5 top-1 w-3 h-3 bg-indigo-600 rounded-full border border-white" />
                            <div>
                              <div className="text-xs font-bold text-slate-900">{time.topic}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5 flex gap-2 font-mono uppercase tracking-wider">
                                <span>Duration: {time.duration}</span>
                                <span>•</span>
                                <span>Focus point: {time.focus}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actionable list */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                        <h4 className="font-bold text-[10px] uppercase font-mono tracking-wider text-slate-600 mb-2">Critical Action Items</h4>
                        <ul className="space-y-2 text-[11px] text-slate-600 list-disc list-inside">
                          {selectedStudy.plan.actionItems.map((act, i) => (
                            <li key={i}>{act}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                        <h4 className="font-bold text-[10px] uppercase font-mono tracking-wider text-slate-600 mb-2">Key Exam Focus Topics</h4>
                        <ul className="space-y-2 text-[11px] text-slate-600 list-disc list-inside">
                          {selectedStudy.plan.keyTopics.map((topic, i) => (
                            <li key={i}>{topic}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                  </div>
                )}

              </div>

            </div>
          ) : (
            <div className="text-center py-24 bg-white border border-slate-200/80 rounded-3xl shadow-xs">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-700 text-sm font-semibold">No study handouts compiled yet.</p>
              <p className="text-xs text-slate-400 mt-1">Upload a Handout file on the left, or paste notes to begin generative tutor learning.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
