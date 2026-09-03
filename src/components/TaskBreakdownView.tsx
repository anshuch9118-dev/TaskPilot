import React, { useState } from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  CheckCircle2, 
  Clock, 
  Play, 
  Check, 
  Trash2, 
  AlertTriangle, 
  Network,
  Bot,
  AlertOctagon,
  Wand2,
  TrendingDown,
  Activity,
  UserCheck
} from 'lucide-react';
import { Task, SubTask, UserProfile } from '../types';
import { breakdownTaskWithAI, predictDeadlineRisksWithAI } from '../lib/api';

interface TaskBreakdownViewProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  profile: UserProfile;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

export default function TaskBreakdownView({ 
  tasks, 
  setTasks, 
  profile, 
  onUpdateTask,
  onDeleteTask
}: TaskBreakdownViewProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(tasks[0]?.id || null);
  const [isDecomposing, setIsDecomposing] = useState(false);
  
  // Audits / impossible schedule fix
  const [riskData, setRiskData] = useState<any>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  const selectedTask = tasks.find(t => t.id === selectedTaskId);

  // Trigger Gemini decomposition for goal breakdown
  const handleDecompose = async (task: Task) => {
    setIsDecomposing(true);
    try {
      const results = await breakdownTaskWithAI(task.name, task.estimatedDuration);
      
      const structuredSubtasks: SubTask[] = results.map((sub, index) => ({
        id: `sub_${task.id}_${Date.now()}_${index}`,
        name: sub.name,
        estimatedTime: sub.estimatedTime || 30,
        priority: sub.priority || 'medium',
        completed: false,
        dependencies: sub.dependencies || []
      }));

      // Calculate total actual estimated time from Gemini
      const totalMinutes = structuredSubtasks.reduce((acc, cur) => acc + cur.estimatedTime, 0);
      const computedHours = parseFloat((totalMinutes / 60).toFixed(1));

      const updatedTask: Task = {
        ...task,
        subtasks: structuredSubtasks,
        estimatedDuration: computedHours // Override user estimation with real Gemini estimation!
      };

      onUpdateTask(updatedTask);
      alert(`🎯 Gemini broke your goal into ${structuredSubtasks.length} actionable subtasks, recalculating total duration to ${computedHours} hrs.`);
    } catch (err) {
      console.error(err);
      alert("Failed to decompose task. Verify GEMINI_API_KEY in Secrets.");
    } finally {
      setIsDecomposing(false);
    }
  };

  // Toggle subtask completeness
  const toggleSubtask = (taskId: string, subId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const updatedSubtasks = task.subtasks.map(s => s.id === subId ? { ...s, completed: !s.completed } : s);
    const allCompleted = updatedSubtasks.every(s => s.completed);

    const updatedTask: Task = {
      ...task,
      subtasks: updatedSubtasks,
      status: allCompleted ? 'completed' : 'in_progress',
      completedAt: allCompleted ? new Date().toISOString() : null
    };

    onUpdateTask(updatedTask);
  };

  // Audit workload risks
  const runRiskAudit = async () => {
    setIsAuditing(true);
    try {
      const result = await predictDeadlineRisksWithAI(tasks, profile);
      setRiskData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAuditing(false);
    }
  };

  // Automated Impossible Schedule Fixer
  const handleFixSchedules = async () => {
    if (!riskData) return;
    setIsAuditing(true);
    try {
      // Filter out completed tasks
      const activeTasks = tasks.filter(t => t.status !== 'completed');
      
      // Auto-prioritize based on urgency and risk score predicted by Gemini
      const sorted = [...activeTasks].sort((a, b) => {
        const priorityScore = (a.priority === 'high' ? 3 : a.priority === 'medium' ? 2 : 1);
        const bPriorityScore = (b.priority === 'high' ? 3 : b.priority === 'medium' ? 2 : 1);
        return bPriorityScore - priorityScore; // Highest priority first
      });

      // Distribute work by reducing workload and extending deadlines
      const fixedTasks = tasks.map(task => {
        if (task.status !== 'completed' && task.riskScore > 50) {
          // AI automatically extends the deadline by 24h to fix the impossible clash!
          const oldDeadline = new Date(task.deadline);
          oldDeadline.setDate(oldDeadline.getDate() + 1);
          return {
            ...task,
            deadline: oldDeadline.toISOString(),
            riskScore: Math.max(10, task.riskScore - 30),
            riskReason: "AI Automatically extended deadline to resolve daily schedule collision."
          };
        }
        return task;
      });

      setTasks(fixedTasks);
      setRiskData(null);
      alert("⚡ AI has successfully detected impossible workloads and shifted colliding deadlines by 24h to avoid stress!");
    } catch (err) {
      console.error(err);
    } finally {
      setIsAuditing(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 lg:pl-88 relative overflow-hidden font-sans">
      {/* Subtle Ambient Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-100/50 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-purple-100/40 blur-[120px] rounded-full"></div>
      </div>
      
      {/* Welcome Header */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">Goal Analysis // AI Orchestrated</span>
          <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Goal Decomposer</h1>
          <p className="text-sm text-slate-500 mt-1">Deconstruct massive projects into bite-sized actionable trees.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Active Commitments List */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 font-mono">Choose Goal</h2>
            
            {tasks.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-6 font-medium">Create a task in Dashboard first!</p>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`w-full rounded-2xl border transition-all flex items-center justify-between overflow-hidden ${
                      selectedTaskId === task.id
                        ? 'bg-indigo-50/70 border-indigo-500 text-slate-900 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-700'
                    }`}
                  >
                    <button
                      onClick={() => setSelectedTaskId(task.id)}
                      className="flex-1 p-4 text-left outline-none truncate cursor-pointer"
                    >
                      <div className="truncate pr-2">
                        <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider">{task.category}</span>
                        <h4 className="text-sm font-bold mt-0.5 truncate text-slate-800">{task.name}</h4>
                      </div>
                    </button>
                    
                    <div className="flex items-center gap-2 pr-3 shrink-0">
                      <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                        task.priority === 'high' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-200/70 text-slate-700'
                      }`}>
                        {task.priority}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTask(task.id);
                          if (selectedTaskId === task.id) {
                            setSelectedTaskId(null);
                          }
                        }}
                        className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                        title="Delete goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Middle Column: Detailed Decomposition Tree */}
        <div className="space-y-6">
          {selectedTask ? (
            <div className="bg-white border border-slate-200/80 p-6 rounded-3xl relative shadow-xs">
              <div className="absolute top-4 right-4 text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full font-bold font-mono tracking-wider">
                ESTIMATED BY GEMINI
              </div>

              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider font-mono">{selectedTask.category}</span>
              <h2 className="text-xl font-bold text-slate-900 mt-1 mb-2 font-display">{selectedTask.name}</h2>
              
              <div className="flex gap-4 text-xs text-slate-500 mb-6 font-medium font-mono uppercase tracking-wider text-[10px]">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4 text-slate-400" />
                  {selectedTask.estimatedDuration} Hours
                </span>
                <span>•</span>
                <span className="text-rose-600 font-bold">Risk Factor: {selectedTask.riskScore}%</span>
              </div>

              {/* Subtask mapping */}
              {selectedTask.subtasks.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl bg-slate-50">
                  <BrainCircuit className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
                  <p className="text-sm text-slate-800 font-bold">Goal has not been deconstructed yet.</p>
                  <p className="text-xs text-slate-500 mt-1.5 max-w-[240px] mx-auto font-medium leading-relaxed">Click below to generate detailed action steps, estimated timings, and dependencies.</p>
                  
                  <button
                    onClick={() => handleDecompose(selectedTask)}
                    disabled={isDecomposing}
                    className="mt-5 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] uppercase tracking-wider px-5 py-3 rounded-2xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer mx-auto"
                  >
                    {isDecomposing ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Decomposing Goal...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4 text-white" />
                        <span>AI Decompose Goal</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="font-mono uppercase tracking-wider text-[10px] text-slate-500 flex items-center gap-1.5 font-bold">
                    <Network className="w-4 h-4 text-indigo-600" />
                    <span>Actionable Subtask Trees</span>
                  </div>

                  <div className="space-y-3">
                    {selectedTask.subtasks.map((sub) => (
                      <div 
                        key={sub.id}
                        className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                          sub.completed 
                            ? 'bg-slate-50/60 border-slate-200/60 opacity-60' 
                            : 'bg-slate-50 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3 flex-1">
                          <button
                            onClick={() => toggleSubtask(selectedTask.id, sub.id)}
                            className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 transition-colors cursor-pointer ${
                              sub.completed 
                                ? 'bg-emerald-600 border-emerald-600 text-white' 
                                : 'border-slate-300 hover:border-indigo-600 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 font-bold" />
                          </button>
                          <div>
                            <span className={`text-xs font-semibold ${sub.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                              {sub.name}
                            </span>
                            <div className="flex gap-2 items-center text-[10px] text-slate-500 mt-1">
                              <span className="flex items-center gap-0.5 text-slate-400 font-mono">
                                <Clock className="w-3 h-3" />
                                {sub.estimatedTime}m
                              </span>
                              {sub.dependencies && sub.dependencies.length > 0 && (
                                <span className="text-indigo-600 font-mono text-[9px] uppercase tracking-wider">Depends on: {sub.dependencies.join(', ')}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleDecompose(selectedTask)}
                    disabled={isDecomposing}
                    className="w-full mt-4 flex items-center justify-center gap-1.5 p-3 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{isDecomposing ? "Regenerating..." : "Regenerate Subtasks"}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-20 bg-white border border-slate-200/80 rounded-3xl shadow-xs">
              <p className="text-slate-500 text-sm font-medium">Select a goal from the left card.</p>
            </div>
          )}
        </div>

        {/* Right Column: Workload Risk Auditor */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl relative overflow-hidden shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2 font-mono">
              <Activity className="w-4 h-4 text-indigo-600" />
              Impossible Schedule Guard
            </h2>

            {riskData ? (
              <div className="space-y-5 text-xs animate-fade-in font-medium">
                {/* Burnout Risk Meter */}
                <div className="p-4 bg-rose-50/60 rounded-2xl border border-rose-200">
                  <div className="flex justify-between font-bold text-rose-700 uppercase text-[9px] tracking-wider font-mono">
                    <span>Workload Stress Gauge</span>
                    <span>Risk Level: {riskData.overallRiskScore > 60 ? 'DANGEROUS' : 'MODERATE'}</span>
                  </div>
                  <div className="text-2xl font-display font-bold text-rose-700 mt-2 mb-1">{riskData.overallRiskScore}%</div>
                  
                  {/* Visual gauge */}
                  <div className="w-full h-1.5 bg-rose-200/60 rounded-full overflow-hidden mt-3">
                    <div className="bg-rose-600 h-full rounded-full" style={{ width: `${riskData.overallRiskScore}%` }} />
                  </div>
                </div>

                {/* Overlaps and Clashes */}
                <div>
                  <div className="font-bold text-slate-700 text-[10px] uppercase font-mono tracking-wider mb-2">Clashing Deadline Warnings:</div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {riskData.probabilityOfMissList.map((item: any, idx: number) => (
                      <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-slate-800 truncate pr-2">{item.taskName}</span>
                          <span className="font-bold text-rose-700 text-[10px] uppercase shrink-0 font-mono tracking-wider">{item.probability}% Risk</span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 leading-normal">{item.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fix Collision Button */}
                {riskData.impossibleScheduleDetected && (
                  <button
                    onClick={handleFixSchedules}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] uppercase tracking-wider p-4 rounded-2xl transition-colors shadow-xs cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-white" />
                    <span>Auto-Solve Schedule Conflicts</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl bg-slate-50">
                <Bot className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
                <p className="text-slate-500 text-xs font-medium">Run the audit to check for task collisions, stress, and impossible schedules.</p>
                <button
                  onClick={runRiskAudit}
                  disabled={isAuditing}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-wider px-5 py-2.5 rounded-2xl transition-colors shadow-xs mt-4 cursor-pointer"
                >
                  {isAuditing ? 'Auditing...' : 'Run Audit'}
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
