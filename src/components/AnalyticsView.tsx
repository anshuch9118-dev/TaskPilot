import React from 'react';
import { 
  BarChart, 
  Bar, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie 
} from 'recharts';
import { 
  Flame, 
  TrendingUp, 
  PieChart as PieIcon, 
  Award, 
  ShieldCheck, 
  Clock, 
  CheckCircle,
  Zap
} from 'lucide-react';
import { Task, UserProfile } from '../types';

interface AnalyticsViewProps {
  tasks: Task[];
  profile: UserProfile;
}

export default function AnalyticsView({ tasks, profile }: AnalyticsViewProps) {
  
  // Stats
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const activeCount = tasks.filter(t => t.status !== 'completed').length;
  
  // Category Breakdown data
  const categories = tasks.reduce((acc: Record<string, number>, task) => {
    acc[task.category] = (acc[task.category] || 0) + 1;
    return acc;
  }, {});

  const categoryChartData = Object.keys(categories).map(cat => ({
    name: cat,
    value: categories[cat]
  }));

  // Productivity Trend Mock Data (completed tasks over last 7 days)
  const productivityTrendData = [
    { day: 'Mon', completed: 2, target: 3 },
    { day: 'Tue', completed: 4, target: 4 },
    { day: 'Wed', completed: 3, target: 5 },
    { day: 'Thu', completed: 5, target: 4 },
    { day: 'Fri', completed: 6, target: 5 },
    { day: 'Sat', completed: 3, target: 3 },
    { day: 'Sun', completed: completedCount, target: 4 }
  ];

  // Colors for Pie cells
  const COLORS = ['#22d3ee', '#6366f1', '#a855f7', '#f43f5e', '#10b981'];

  return (
    <div className="flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 lg:pl-88 relative overflow-hidden font-sans">
      {/* Ambient Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-96 h-96 bg-indigo-100/50 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-purple-100/40 blur-[120px] rounded-full"></div>
      </div>
      
      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">Performance Audit // METRICS MATRIX</span>
          <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Analytics Hub</h1>
          <p className="text-sm text-slate-500 mt-1">Your cognitive focus trends, workload classifications, and XP multipliers.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        
        {/* Left Column Area Chart: Focus trends */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 font-mono">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Productive Output Trend (Last 7 Days)
            </h2>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={productivityTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)' }}
                  labelStyle={{ color: '#475569', fontSize: '11px', fontWeight: 'bold', fontFamily: 'monospace' }}
                  itemStyle={{ fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#0ea5e9" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCompleted)" />
                <Area type="monotone" dataKey="target" name="Daily Target" stroke="#6366f1" strokeWidth={1.5} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorTarget)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column Pie Chart: Classification breakdown */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 mb-6 font-mono">
            <PieIcon className="w-4 h-4 text-indigo-600" />
            Workload Distribution
          </h2>

          <div className="h-64 w-full flex flex-col justify-between items-center">
            {categoryChartData.length === 0 ? (
              <p className="text-slate-400 text-xs text-center pt-20 font-medium">No categories to display.</p>
            ) : (
              <>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)' }}
                        itemStyle={{ fontSize: '11px', color: '#1e293b' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Pie legend */}
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2">
                  {categoryChartData.map((entry, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                      <span>{entry.name} ({entry.value})</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      {/* Stats Cards bento bento */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Total XP accumulated */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-4 shadow-xs">
          <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600 border border-indigo-100">
            <Zap className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-wider">Total XP Score</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 font-display">{profile.xp} XP</div>
          </div>
        </div>

        {/* Level rating */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-4 shadow-xs">
          <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600 border border-indigo-100">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-wider">Focus Rank Status</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 font-display">Lvl {profile.level}</div>
          </div>
        </div>

        {/* Streak active */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-4 shadow-xs">
          <div className="p-3 bg-amber-50 rounded-2xl text-amber-600 border border-amber-100">
            <Flame className="w-6 h-6 animate-bounce text-amber-500" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-wider">Consecutive Days</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 font-display">{profile.streak} Days</div>
          </div>
        </div>

        {/* Completed tasks count */}
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-4 shadow-xs">
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 border border-emerald-100">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-wider">Completed Tasks</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 font-display">{completedCount} tasks</div>
          </div>
        </div>

      </div>

    </div>
  );
}
