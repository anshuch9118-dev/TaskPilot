import React, { useState } from 'react';
import { 
  Sparkles, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  CheckSquare, 
  Brain, 
  AlertOctagon, 
  Flame, 
  PlusCircle, 
  Search,
  Check,
  TrendingUp,
  RotateCcw,
  Trash2,
  Bot,
  Calendar,
  RefreshCw,
  Puzzle,
  Target,
  MessageSquare,
  FileText,
  Bell,
  Lock,
  LogIn,
  UserPlus,
  LogOut,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Info
} from 'lucide-react';
import { Task, UserProfile } from '../types';
import { parseTasksWithAI, predictDeadlineRisksWithAI } from '../lib/api';
import { registerUserWithEmail, loginUserWithEmail } from '../lib/firebase';

interface DashboardViewProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  profile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  onAddTask: (task: Task) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  setCurrentTab: (tab: string) => void;
}

export default function DashboardView({ 
  tasks, 
  setTasks, 
  profile, 
  setProfile,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  setCurrentTab
}: DashboardViewProps) {
  const [nlpInput, setNlpInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [manualTask, setManualTask] = useState({ name: '', deadline: '', priority: 'medium', category: 'General' });
  const [riskData, setRiskData] = useState<any>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  // New States for TaskPilot Info Guide and Account Sync History Auth Action
  const [showAbout, setShowAbout] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const handleInDashboardAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    
    if (!authEmail.trim() || !authPassword) {
      setAuthError('Please fill out all required fields.');
      return;
    }
    
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        if (!authName.trim()) {
          setAuthError('Please provide a display name.');
          setAuthLoading(false);
          return;
        }
        const user = await registerUserWithEmail(authEmail.trim(), authPassword, authName.trim());
        const newProf = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          goals: ['Master TaskPilot', 'Complete assignment before deadline'],
          workingHoursStart: '09:00',
          workingHoursEnd: '18:00',
          energyPreference: 'morning' as const,
          focusDuration: 25,
          coachingStyle: 'tough_love' as const,
          xp: 150,
          level: 1,
          streak: 1,
          lastActiveDate: new Date().toISOString().split('T')[0],
          achievements: ['welcome_onboard']
        };
        
        const cached = localStorage.getItem('v2s_profiles_list');
        const profiles = cached ? JSON.parse(cached) : [];
        const updatedList = [...profiles.filter((p: any) => p.email.toLowerCase() !== authEmail.toLowerCase()), newProf];
        localStorage.setItem('v2s_profiles_list', JSON.stringify(updatedList));
        localStorage.setItem('v2s_profile', JSON.stringify(newProf));
        setProfile(newProf);
        setAuthSuccess(`🎉 Account registered as ${user.displayName}! Your task history is now safely synced.`);
        setAuthEmail('');
        setAuthPassword('');
        setAuthName('');
      } else {
        const user = await loginUserWithEmail(authEmail.trim(), authPassword);
        const cached = localStorage.getItem('v2s_profiles_list');
        const profiles = cached ? JSON.parse(cached) : [];
        let matchedProf = profiles.find((p: any) => p.uid === user.uid || p.email.toLowerCase() === authEmail.toLowerCase());
        if (!matchedProf) {
          matchedProf = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || 'TaskPilot Student',
            goals: ['Master TaskPilot'],
            workingHoursStart: '09:00',
            workingHoursEnd: '18:00',
            energyPreference: 'morning' as const,
            focusDuration: 25,
            coachingStyle: 'tough_love' as const,
            xp: 150,
            level: 1,
            streak: 1,
            lastActiveDate: new Date().toISOString().split('T')[0],
            achievements: ['welcome_onboard']
          };
          const updatedList = [...profiles, matchedProf];
          localStorage.setItem('v2s_profiles_list', JSON.stringify(updatedList));
        }
        localStorage.setItem('v2s_profile', JSON.stringify(matchedProf));
        setProfile(matchedProf);
        setAuthSuccess(`⚡ Welcome back, ${matchedProf.displayName}! Your history and session have been synchronized.`);
        setAuthEmail('');
        setAuthPassword('');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication action failed. Please check your details.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Statistics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  // Urgent/High priority tasks
  const highPriorityTasks = tasks.filter(t => t.priority === 'high' && t.status !== 'completed');
  const upcomingDeadlines = tasks
    .filter(t => t.status !== 'completed')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 3);

  // Parse natural language task lists using Gemini
  const handleNlpParse = async () => {
    if (!nlpInput.trim()) return;
    setIsParsing(true);
    try {
      const parsedTasks = await parseTasksWithAI(nlpInput, new Date().toISOString().split('T')[0]);
      
      parsedTasks.forEach((pTask, index) => {
        const fullTask: Task = {
          id: `task_ai_${Date.now()}_${index}`,
          userId: profile.uid,
          name: pTask.name || "AI Task",
          deadline: pTask.deadline || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          priority: pTask.priority || 'medium',
          estimatedDuration: pTask.estimatedDuration || 2,
          category: pTask.category || 'General',
          difficulty: pTask.difficulty || 'medium',
          focusLevel: pTask.focusLevel || 'medium',
          subtasks: [],
          status: 'todo',
          executionOrder: index + 1,
          scheduledTime: pTask.bestTimeToWork || null,
          completedAt: null,
          postponeCount: 0,
          riskScore: pTask.priority === 'high' ? 50 : 20,
          bestTimeToWork: pTask.bestTimeToWork
        };
        onAddTask(fullTask);
      });

      // Reward XP for using Gemini extraction
      const xpReward = parsedTasks.length * 50;
      setProfile(prev => ({
        ...prev,
        xp: prev.xp + xpReward,
        level: Math.floor((prev.xp + xpReward) / 1000) + 1
      }));

      setNlpInput('');
      alert(`🎯 AI extracted and scheduled ${parsedTasks.length} tasks! You gained +${xpReward} XP.`);
    } catch (error: any) {
      console.error(error);
      alert("Oops! Make sure your GEMINI_API_KEY is configured in Secrets or try again.");
    } finally {
      setIsParsing(false);
    }
  };

  // Quick manual add
  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTask.name || !manualTask.deadline) return;

    const fullTask: Task = {
      id: `task_man_${Date.now()}`,
      userId: profile.uid,
      name: manualTask.name,
      deadline: new Date(manualTask.deadline).toISOString(),
      priority: manualTask.priority as 'high' | 'medium' | 'low',
      estimatedDuration: 1.5,
      category: manualTask.category,
      difficulty: 'medium',
      focusLevel: 'medium',
      subtasks: [],
      status: 'todo',
      executionOrder: tasks.length + 1,
      scheduledTime: null,
      completedAt: null,
      postponeCount: 0,
      riskScore: manualTask.priority === 'high' ? 40 : 15,
    };

    onAddTask(fullTask);
    setManualTask({ name: '', deadline: '', priority: 'medium', category: 'General' });
  };

  // Run AI Workload and Burnout Audit
  const handleWorkloadAudit = async () => {
    setIsAuditing(true);
    try {
      const data = await predictDeadlineRisksWithAI(tasks, profile);
      setRiskData(data);
      
      // Update tasks risk score based on Gemini evaluation
      if (data.probabilityOfMissList) {
        setTasks(prev => prev.map(task => {
          const match = data.probabilityOfMissList.find((item: any) => item.taskId === task.id);
          if (match) {
            return { ...task, riskScore: match.probability, riskReason: match.reason };
          }
          return task;
        }));
      }
    } catch (err) {
      console.error(err);
      alert("Failed to analyze risk list. Verify your API key in Secrets.");
    } finally {
      setIsAuditing(false);
    }
  };

  const toggleTaskStatus = (task: Task) => {
    const isNowCompleted = task.status !== 'completed';
    const updated: Task = {
      ...task,
      status: isNowCompleted ? 'completed' : 'todo',
      completedAt: isNowCompleted ? new Date().toISOString() : null
    };
    onUpdateTask(updated);

    if (isNowCompleted) {
      // Add XP reward for completing task
      const multiplier = task.priority === 'high' ? 150 : task.priority === 'medium' ? 100 : 50;
      setProfile(prev => ({
        ...prev,
        xp: prev.xp + multiplier,
        level: Math.floor((prev.xp + multiplier) / 1000) + 1
      }));
    }
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 lg:pl-88 relative overflow-hidden font-sans">
      {/* Ambient Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-100/50 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-purple-100/40 blur-[150px] rounded-full"></div>
      </div>

      {/* Upper Welcome Header */}
      <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">System Status // Optimized</span>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Hello, {profile.displayName}!</h1>
          <p className="text-xs text-slate-500 mt-1">You have {tasks.filter(t => t.status !== 'completed').length} active commitments before deadlines strike.</p>
        </div>

        <button 
          onClick={handleWorkloadAudit}
          disabled={isAuditing}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px] px-5 py-3 rounded-2xl hover:bg-slate-800 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
        >
          <AlertOctagon className="w-4 h-4 text-white" />
          <span>{isAuditing ? 'Auditing Load...' : 'AI Burnout & Risk Audit'}</span>
        </button>
      </div>

      {/* TaskPilot Immersive Onboarding & Auth Deck */}
      <div className="relative z-10 bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl mb-8 shadow-xs">
        <div className="flex flex-col lg:flex-row justify-between gap-8">
          
          {/* Secure Sync / In-Dashboard Auth Col (First on mobile and desktop) */}
          <div className="w-full lg:w-96 bg-slate-50 border border-slate-200 p-5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 blur-xl rounded-full" />
            
            <div>
              <div className="flex items-center gap-1.5 text-indigo-700 font-mono text-[9px] uppercase tracking-wider font-extrabold mb-2">
                <Lock className="w-3 h-3" />
                <span>TaskPilot Secure Sync</span>
              </div>

              {/* Check if logged in */}
              {profile.uid !== 'sandbox_user_id' ? (
                <div className="space-y-4">
                  <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-emerald-600 rounded-full animate-pulse" />
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Sync Status: Active</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1.5">
                      Logged in as <strong className="text-indigo-900 font-mono text-[10px] sm:text-xs break-all">{profile.email}</strong>.
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Your schedules, statistics, study materials, and coaching histories are synchronized.
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[10px] text-slate-600 font-mono">
                    <div className="flex justify-between border-b border-slate-200/80 py-1">
                      <span>USER ID:</span>
                      <span className="text-slate-800 max-w-40 truncate">{profile.uid}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/80 py-1">
                      <span>TASKS TRACKED:</span>
                      <span className="text-indigo-700 font-bold">{tasks.length}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>ACTIVE STREAK:</span>
                      <span className="text-amber-700 font-bold">{profile.streak} Days</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setCurrentTab('profile')}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] uppercase tracking-wider py-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <span>View Account Profile</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-[10px] text-amber-800 leading-normal">
                    ⚠️ You are using the guest sandbox session. Create or log in to a personal account below to secure your history.
                  </div>

                  <div className="flex border-b border-slate-200">
                    <button 
                      onClick={() => { setAuthMode('signup'); setAuthError(''); setAuthSuccess(''); }}
                      className={`flex-1 pb-2 text-[10px] font-extrabold uppercase tracking-wider text-center transition-colors cursor-pointer ${authMode === 'signup' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}
                    >
                      Sign Up
                    </button>
                    <button 
                      onClick={() => { setAuthMode('login'); setAuthError(''); setAuthSuccess(''); }}
                      className={`flex-1 pb-2 text-[10px] font-extrabold uppercase tracking-wider text-center transition-colors cursor-pointer ${authMode === 'login' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}
                    >
                      Log In
                    </button>
                  </div>

                  <form onSubmit={handleInDashboardAuth} className="space-y-2.5">
                    {authError && (
                      <p className="text-[10px] text-rose-700 font-medium bg-rose-50 p-2 rounded-lg border border-rose-200">{authError}</p>
                    )}
                    {authSuccess && (
                      <p className="text-[10px] text-emerald-700 font-medium bg-emerald-50 p-2 rounded-lg border border-emerald-200">{authSuccess}</p>
                    )}

                    {authMode === 'signup' && (
                      <input
                        type="text"
                        placeholder="Your Display Name"
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 placeholder-slate-400"
                      />
                    )}

                    <input
                      type="email"
                      placeholder="Email Address"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 placeholder-slate-400"
                    />

                    <input
                      type="password"
                      placeholder="Password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 placeholder-slate-400"
                    />

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-[10px] uppercase tracking-wider py-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      {authMode === 'signup' ? <UserPlus className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                      <span>{authLoading ? 'Authenticating...' : authMode === 'signup' ? 'Create Account' : 'Log In Account'}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
            
            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-400">
              <span>TaskPilot Secure Layer</span>
              <span>AES-256 local</span>
            </div>
          </div>

          {/* Brand Info Col (Second on mobile and desktop) */}
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-2">
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono">
                Introducing TaskPilot
              </span>
              <span className="bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono">
                v2.1 AI Active
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight">
                TaskPilot – Your AI Guide to Getting Things Done.
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed mt-2">
                TaskPilot is an AI-powered productivity companion that helps users complete tasks before deadlines instead of simply reminding them. Powered by Google Gemini AI, it intelligently plans schedules, prioritizes work, breaks down complex tasks, and adapts plans in real time to keep users productive and organized.
              </p>
              <p className="text-xs text-slate-500 leading-relaxed mt-1.5">
                Whether you're a student, professional, or entrepreneur, TaskPilot acts as your personal AI coach, guiding you on what to do next so you never miss an important commitment.
              </p>
            </div>

            {/* Collapsible Key Features Checklist */}
            <div className="border-t border-slate-100 pt-3">
              <button 
                onClick={() => setShowAbout(!showAbout)}
                className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
              >
                {showAbout ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>{showAbout ? "Hide Key Features Detail" : "View Key Features Detail"}</span>
              </button>

              {showAbout && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 animate-fade-in">
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">🤖</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">AI Smart Task Creation</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Create tasks using natural language, with automatic priority, deadline, and category detection.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">📅</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Intelligent Daily Planner</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Generates personalized schedules based on your workload and available time.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">🔄</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Dynamic Rescheduling</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Instantly reorganizes your schedule when tasks are delayed or priorities change.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">🧩</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">AI Task Breakdown</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Splits large goals into smaller, actionable subtasks with time estimates.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">🎯</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Focus Mode</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Stay distraction-free with Pomodoro sessions, progress tracking, and AI motivation.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">⚠️</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Deadline Risk Prediction</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Predicts missed deadlines and suggests ways to stay on track.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">💬</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">AI Productivity Assistant</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Chat with Gemini for planning, productivity tips, and task guidance.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">📄</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Smart Study Assistant</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Upload notes or PDFs to generate summaries, quizzes, flashcards, and revision plans.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">📊</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Productivity Analytics</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Track task completion, focus time, streaks, and overall productivity.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <span className="text-lg">🔔</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Smart Notifications</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Receive intelligent reminders that encourage action, not just alerts.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start bg-slate-50 p-3 rounded-2xl border border-slate-200/80 md:col-span-2">
                    <span className="text-lg">🔐</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Secure Authentication & Sync</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Login with Email or Google and securely sync your data using Firebase.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Bento Stats Row */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        
        {/* Progress Card */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-3xl relative overflow-hidden shadow-xs">
          <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Completion Rate</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-4xl font-display font-bold text-slate-900">{completionRate}%</span>
            <span className="text-xs text-emerald-600 font-semibold">+{completedTasks} today</span>
          </div>
          {/* Progress visual bar */}
          <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${completionRate}%` }} />
          </div>
        </div>

        {/* Burnout Meter */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-3xl relative overflow-hidden shadow-xs">
          <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Burnout Risk Score</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-4xl font-display font-bold text-rose-600">{riskData?.overallRiskScore || 35}%</span>
            <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 uppercase">
              {riskData?.overallRiskScore && riskData.overallRiskScore > 60 ? 'HIGH' : 'MODERATE'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-3 font-medium">Based on duration overload & overlapping times.</p>
        </div>

        {/* High Urgency commit */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-3xl relative overflow-hidden shadow-xs">
          <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">High Risk Deadlines</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-4xl font-display font-bold text-amber-600">{highPriorityTasks.length}</span>
            <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 uppercase ml-2">Immediate</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-3 font-medium">High priority tasks with soonest deadlines.</p>
        </div>

        {/* Level up XP widget */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-3xl flex flex-col justify-between shadow-xs">
          <div>
            <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Streak & Level</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-2xl font-display font-bold text-slate-900">Level {profile.level}</span>
              <div className="flex items-center gap-1 text-amber-800 font-bold text-[10px] uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {profile.streak} Days
              </div>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 mt-2 font-medium">
            Collect {1000 * profile.level - profile.xp} XP more to level up your productivity status.
          </div>
        </div>

      </div>

      {/* Main Body Grid */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Natural Language Input & Task Board */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Natural Language Smart Extractor */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl relative shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider font-display">
                <Brain className="w-5 h-5 text-indigo-600" />
                AI Natural Language Task Stream
              </h2>
              <div className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-bold border border-indigo-200 uppercase tracking-wider font-mono">
                <Sparkles className="w-3 h-3 text-indigo-600" />
                <span>POWERED BY GEMINI AI</span>
              </div>
            </div>
            
            <p className="text-xs text-slate-500 mb-4">Pasted syllabus details, WhatsApp group announcements, or emails? Throw them in here. Gemini extracts, categorizes, estimates durations, and populates schedules.</p>

            <div className="space-y-3">
              <textarea
                value={nlpInput}
                onChange={(e) => setNlpInput(e.target.value)}
                placeholder="e.g. I have a DBMS assignment tomorrow, an ML project presentation on Wednesday, a DSA coding challenge on Friday morning, and must revise Compiler Design for mock test."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                rows={3}
              />
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Tip: Try entering multiple commitments with dates.</span>
                <button
                  onClick={handleNlpParse}
                  disabled={isParsing || !nlpInput.trim()}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded-2xl transition-all disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {isParsing ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Parsing Commitment Stream...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-white" />
                      <span>Parse Commitments</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Active Tasks list */}
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider font-display">
                <CheckSquare className="w-5 h-5 text-indigo-600" />
                Active Commitment Board ({tasks.filter(t => t.status !== 'completed').length})
              </h2>
            </div>

            {/* Task list */}
            {tasks.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl bg-slate-50">
                <p className="text-slate-500 text-sm">No tasks tracked yet. Try entering some above or below!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div 
                    key={task.id}
                    className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                      task.status === 'completed' 
                        ? 'bg-slate-50/60 border-slate-200/60 opacity-60' 
                        : 'bg-white hover:bg-slate-50/80 border-slate-200/80 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1 mr-4">
                      {/* Checkbox button */}
                      <button 
                        onClick={() => toggleTaskStatus(task)}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                          task.status === 'completed' 
                            ? 'bg-emerald-600 border-emerald-600 text-white' 
                            : 'border-slate-300 hover:border-indigo-600 text-transparent hover:text-indigo-600'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-sm font-semibold ${task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {task.name}
                          </span>
                          
                          {/* Priority Tag */}
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            task.priority === 'high' 
                              ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                              : task.priority === 'medium' 
                                ? 'bg-amber-50 text-amber-800 border border-amber-200' 
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}>
                            {task.priority}
                          </span>

                          {/* Category */}
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider border border-slate-200">
                            {task.category}
                          </span>
                        </div>

                        {/* Deadline & details info */}
                        <div className="flex flex-wrap items-center gap-3 text-slate-500 text-xs mt-1">
                          <span className="flex items-center gap-1 font-mono uppercase tracking-wider text-[10px]">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {task.estimatedDuration} hrs est.
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-mono uppercase tracking-wider text-[10px]">
                            <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />
                            Due: {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>

                          {/* Risk warning */}
                          {task.riskScore > 40 && task.status !== 'completed' && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1 text-rose-700 font-bold text-[9px] uppercase bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                Risk: {task.riskScore}%
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Delete Task Button */}
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-all cursor-pointer shrink-0"
                      title="Remove commitment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Quick manual input form */}
            <form onSubmit={handleManualAdd} className="mt-6 flex flex-wrap gap-3 items-end pt-6 border-t border-slate-100">
              <div className="flex-1 min-w-[200px]">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Fast Add Commitment</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Revise System Design notes"
                  value={manualTask.name}
                  onChange={(e) => setManualTask(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 mt-1 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="w-[150px]">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Deadline</label>
                <input
                  type="date"
                  required
                  value={manualTask.deadline}
                  onChange={(e) => setManualTask(prev => ({ ...prev, deadline: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 mt-1 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="w-[110px]">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Priority</label>
                <select
                  value={manualTask.priority}
                  onChange={(e) => setManualTask(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 mt-1 focus:bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl transition font-bold cursor-pointer shadow-xs"
              >
                <Plus className="w-5 h-5 text-white" />
              </button>
            </form>

          </div>

        </div>

        {/* Right Column: AI Suggestions & Mitigations */}
        <div className="space-y-8">
          
          {/* Upcoming Deadlines Radar */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2 font-mono">
              <Clock className="w-4 h-4 text-amber-600" />
              Deadline Radar
            </h2>

            <div className="space-y-3">
              {upcomingDeadlines.length === 0 ? (
                <p className="text-slate-400 text-xs text-center py-4">No deadlines upcoming. Relax!</p>
              ) : (
                upcomingDeadlines.map((task) => {
                  const daysLeft = Math.ceil((new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={task.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-slate-800 block truncate max-w-[150px]">{task.name}</span>
                        <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                          daysLeft <= 1 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-200/70 text-slate-700'
                        }`}>
                          {daysLeft <= 0 ? 'DUE TODAY' : `${daysLeft}d left`}
                        </span>
                      </div>
                      <div className="mt-2 text-[10px] text-slate-500 flex justify-between font-mono uppercase tracking-wider">
                        <span>{task.category}</span>
                        <span className="font-bold text-rose-600">Risk: {task.riskScore}%</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* AI Auditor Plan Output */}
          {riskData && (
            <div className="bg-indigo-50/70 border border-indigo-100 p-6 rounded-3xl relative overflow-hidden shadow-xs">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-900 mb-3 flex items-center gap-1.5 font-mono">
                <Brain className="w-4 h-4 text-indigo-600" />
                AI Workload Audit Log
              </h2>
              <div className="space-y-4 text-xs">
                <div>
                  <div className="font-bold text-indigo-950 uppercase tracking-wide text-[10px]">Mitigation Strategy:</div>
                  <ul className="list-disc list-inside text-slate-700 mt-1.5 space-y-1.5">
                    {riskData.suggestedMitigations.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-white rounded-xl border border-indigo-100">
                  <div className="font-bold text-indigo-950 mb-1 uppercase tracking-wide text-[10px]">Recommended Resolution:</div>
                  <p className="text-slate-600 leading-relaxed text-[11px]">{riskData.resolutionPlan}</p>
                </div>
              </div>
            </div>
          )}

          {/* Productivity achievements */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-1.5 font-mono">
              <Flame className="w-4 h-4 text-amber-500" />
              Achievements Unlocked
            </h2>

            <div className="space-y-3 text-xs">
              <div className="flex gap-3 items-center p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="p-1.5 bg-amber-50 rounded-lg text-amber-600 text-sm">🎯</div>
                <div>
                  <div className="font-bold text-slate-800">First Milestone</div>
                  <p className="text-slate-500 text-[10px]">Create your very first parsed task list with Gemini</p>
                </div>
              </div>
              <div className="flex gap-3 items-center p-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600 text-sm">⚡</div>
                <div>
                  <div className="font-bold text-slate-800">Time Master</div>
                  <p className="text-slate-500 text-[10px]">Establish an hourly focus session with zero skips</p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
