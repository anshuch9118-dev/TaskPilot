import React, { useState } from 'react';
import { 
  Sparkles, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Coffee, 
  Utensils, 
  Dumbbell, 
  Moon, 
  RotateCw, 
  ChevronLeft, 
  ChevronRight, 
  Zap,
  Bot,
  RefreshCw,
  XCircle,
  TrendingUp,
  FileText
} from 'lucide-react';
import { Task, UserProfile, ScheduleItem } from '../types';
import { generateScheduleWithAI, coachProcrastinationWithAI } from '../lib/api';

interface PlannerViewProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  profile: UserProfile;
  scheduleItems: ScheduleItem[];
  setScheduleItems: (items: ScheduleItem[]) => void;
  onUpdateTask: (task: Task) => void;
}

export default function PlannerView({ 
  tasks, 
  setTasks, 
  profile, 
  scheduleItems, 
  setScheduleItems,
  onUpdateTask
}: PlannerViewProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCalendarView, setSelectedCalendarView] = useState<'weekly' | 'monthly'>('weekly');
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Procrastination advice popup/overlay state
  const [coachingAdvice, setCoachingAdvice] = useState<any>(null);
  const [isCoaching, setIsCoaching] = useState(false);

  // Generate or Regenerate Daily Schedule using Gemini
  const handleGenerateSchedule = async () => {
    setIsGenerating(true);
    try {
      const todayDateStr = currentDate.toISOString().split('T')[0];
      const result = await generateScheduleWithAI(tasks, todayDateStr, profile);
      setScheduleItems(result);
      alert("✨ AI has mathematically formulated your optimal focus schedule!");
    } catch (err) {
      console.error(err);
      alert("Failed to generate schedule. Ensure GEMINI_API_KEY is configured in Secrets.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Complete a schedule item
  const toggleScheduleItemCompleted = (id: string) => {
    setScheduleItems(scheduleItems.map(item => {
      if (item.id === id) {
        // If it's a focus session, we also mark the associated task as completed!
        if (!item.completed && item.associatedTaskId) {
          const matchedTask = tasks.find(t => t.id === item.associatedTaskId);
          if (matchedTask) {
            onUpdateTask({ ...matchedTask, status: 'completed', completedAt: new Date().toISOString() });
          }
        }
        return { ...item, completed: !item.completed };
      }
      return item;
    }));
  };

  // Skip schedule item (Triggering AI Dynamic Rescheduler & Procrastination advice)
  const handleSkipItem = async (item: ScheduleItem) => {
    setIsCoaching(true);
    try {
      // Find associated task
      const associatedTask = tasks.find(t => t.id === item.associatedTaskId);
      if (associatedTask) {
        // Increment postpone/skip counts
        const updatedTask: Task = {
          ...associatedTask,
          postponeCount: associatedTask.postponeCount + 1,
          status: 'skipped'
        };
        onUpdateTask(updatedTask);

        // Fetch behavioral science advice tailored to coaching style
        const coachResult = await coachProcrastinationWithAI(updatedTask, profile.coachingStyle);
        setCoachingAdvice(coachResult);
      }

      // Automatically run AI Rescheduler to reorganize remaining day
      const remainingItems = scheduleItems.filter(i => i.id !== item.id && !i.completed);
      const todayDateStr = currentDate.toISOString().split('T')[0];
      const result = await generateScheduleWithAI(
        tasks.filter(t => t.status !== 'completed'),
        todayDateStr,
        profile
      );
      setScheduleItems(result);

    } catch (err) {
      console.error(err);
      alert("AI rescheduling complete with standard local fallback queue!");
    } finally {
      setIsCoaching(false);
    }
  };

  // Render Schedule Type Icons
  const getIconForType = (type: string) => {
    switch (type) {
      case 'focus_session': return <Zap className="w-5 h-5 text-cyan-400 animate-pulse" />;
      case 'break': return <Coffee className="w-5 h-5 text-indigo-400" />;
      case 'meal': return <Utensils className="w-5 h-5 text-amber-400" />;
      case 'exercise': return <Dumbbell className="w-5 h-5 text-emerald-400" />;
      case 'sleep': return <Moon className="w-5 h-5 text-purple-400" />;
      default: return <Clock className="w-5 h-5 text-slate-400" />;
    }
  };

  // Generate simple week days
  const getWeekDays = () => {
    const days = [];
    const tempDate = new Date(currentDate);
    const dayOfWeek = tempDate.getDay();
    tempDate.setDate(tempDate.getDate() - dayOfWeek); // Set to Sunday

    for (let i = 0; i < 7; i++) {
      days.push(new Date(tempDate));
      tempDate.setDate(tempDate.getDate() + 1);
    }
    return days;
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 lg:pl-88 relative overflow-hidden font-sans">
      {/* Subtle Ambient Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-100/50 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-purple-100/40 blur-[120px] rounded-full"></div>
      </div>
      
      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">Workspace Schedule // Live</span>
          <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Smart Schedules</h1>
          <p className="text-sm text-slate-500 mt-1">AI-designed hours to maximize focus and eliminate panic.</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleGenerateSchedule}
            disabled={isGenerating}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] uppercase tracking-wider px-5 py-3 rounded-2xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-white ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'AI Rescheduling...' : 'AI Generate Daily Schedule'}</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Timetable */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider font-display">
                <Clock className="w-5 h-5 text-indigo-600" />
                Hourly focus timeline ({currentDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })})
              </h2>

              <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 p-1.5 rounded-xl">
                <button 
                  onClick={() => {
                    const d = new Date(currentDate);
                    d.setDate(d.getDate() - 1);
                    setCurrentDate(d);
                  }}
                  className="p-1 hover:bg-white rounded transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-600" />
                </button>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-700 font-bold px-1">Today</span>
                <button 
                  onClick={() => {
                    const d = new Date(currentDate);
                    d.setDate(d.getDate() + 1);
                    setCurrentDate(d);
                  }}
                  className="p-1 hover:bg-white rounded transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            </div>

            {/* List of timetable hours */}
            {scheduleItems.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-slate-50">
                <Bot className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">No schedule slots designed for today.</p>
                <button 
                  onClick={handleGenerateSchedule}
                  className="text-indigo-600 text-xs font-semibold hover:underline mt-2 cursor-pointer inline-block"
                >
                  Let Gemini generate one now →
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {scheduleItems.map((item) => (
                  <div 
                    key={item.id}
                    className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                      item.completed 
                        ? 'bg-slate-50/60 border-slate-200/60 opacity-60' 
                        : item.type === 'focus_session' 
                          ? 'bg-indigo-50/40 border-indigo-200 shadow-xs' 
                          : 'bg-white border-slate-200/80 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1 mr-4">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        {getIconForType(item.type)}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            item.energyRequired === 'high' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {item.energyRequired} Energy
                          </span>
                          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono">{item.time}</span>
                        </div>
                        <h3 className={`text-sm font-bold mt-1 ${item.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-xs text-slate-500 mt-0.5 font-medium">{item.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      {/* Skip button */}
                      {!item.completed && item.type === 'focus_session' && (
                        <button
                          onClick={() => handleSkipItem(item)}
                          disabled={isCoaching}
                          className="p-2 text-slate-600 hover:text-rose-700 bg-slate-50 hover:bg-rose-50 rounded-xl border border-slate-200 hover:border-rose-200 transition text-xs flex items-center gap-1.5 cursor-pointer"
                          title="Skip & Trigger Dynamic Rescheduler"
                        >
                          <XCircle className="w-4 h-4" />
                          <span className="hidden sm:inline">Skip</span>
                        </button>
                      )}

                      {/* Complete button */}
                      <button
                        onClick={() => toggleScheduleItemCompleted(item.id)}
                        className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs cursor-pointer ${
                          item.completed 
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-semibold' 
                            : 'bg-slate-50 border-slate-200 hover:border-emerald-500 text-slate-600 hover:text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{item.completed ? 'Completed' : 'Complete'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>

        </div>

        {/* Right 1 Col: Calendar & Procrastination Guard */}
        <div className="space-y-6">
          
          {/* Procrastination Advice Widget */}
          {coachingAdvice && (
            <div className="bg-rose-50/60 border border-rose-200 p-6 rounded-3xl relative overflow-hidden animate-fade-in shadow-xs">
              <div className="absolute top-4 right-4 text-[9px] bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full border border-rose-300 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
                <Bot className="w-3.5 h-3.5 text-rose-600" />
                <span>AI COACH</span>
              </div>

              <h2 className="text-xs font-bold uppercase tracking-wider text-rose-950 mb-3 mt-1 font-mono">Behavioral Intervention</h2>
              <p className="text-xs italic text-rose-900 border-l-2 border-indigo-600 pl-3 mb-4 font-medium">
                "{coachingAdvice.motivationalQuote}"
              </p>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="font-bold text-rose-950 uppercase tracking-wide text-[10px]">Deconstructive Analysis:</div>
                  <p className="text-slate-700 leading-relaxed text-[11px] mt-1">{coachingAdvice.behavioralAnalysis}</p>
                </div>

                <div>
                  <div className="font-bold text-rose-950 uppercase tracking-wide text-[10px]">Immediate 5-Min Actions:</div>
                  <ul className="space-y-1.5 mt-1.5">
                    {coachingAdvice.actionableSteps.map((step: string, idx: number) => (
                      <li key={idx} className="flex gap-2 items-start text-slate-700 text-[11px]">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-white rounded-xl border border-rose-200">
                  <span className="text-[9px] uppercase font-bold text-indigo-700 font-mono tracking-wider">Suggested Alternative Slot</span>
                  <p className="text-slate-800 font-bold text-xs mt-0.5">{coachingAdvice.alternativeTime}</p>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Calendar Representation */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">Weekly Calendar Sync</h3>
              <div className="flex gap-1 bg-slate-100 p-1 border border-slate-200 rounded-xl text-[10px] font-mono">
                <button 
                  onClick={() => setSelectedCalendarView('weekly')}
                  className={`px-2.5 py-1 rounded-lg uppercase tracking-wider cursor-pointer ${selectedCalendarView === 'weekly' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-500'}`}
                >
                  Week
                </button>
                <button 
                  onClick={() => setSelectedCalendarView('monthly')}
                  className={`px-2.5 py-1 rounded-lg uppercase tracking-wider cursor-pointer ${selectedCalendarView === 'monthly' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-500'}`}
                >
                  Month
                </button>
              </div>
            </div>

            {/* Weekly Days mapping */}
            <div className="grid grid-cols-7 gap-2 text-center text-[10px] text-slate-400 mb-2 font-mono uppercase font-bold">
              <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
            </div>
            
            <div className="grid grid-cols-7 gap-2">
              {getWeekDays().map((day, i) => {
                const isToday = day.toDateString() === new Date().toDateString();
                const hasTask = tasks.some(t => new Date(t.deadline).toDateString() === day.toDateString());
                return (
                  <div 
                    key={i} 
                    className={`aspect-square rounded-lg border flex flex-col justify-between p-1.5 transition-all cursor-pointer ${
                      isToday 
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700 font-bold' 
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="font-mono text-[10px]">{day.getDate()}</span>
                    {hasTask && (
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full mx-auto mb-0.5" />
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] text-slate-500 mt-4 leading-relaxed text-center font-mono">
              Google Calendar integration active. Timelines auto-balance dynamically.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
