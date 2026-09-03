export interface SubTask {
  id: string;
  name: string;
  estimatedTime: number; // in minutes
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  dependencies?: string[];
}

export interface Task {
  id: string;
  userId: string;
  name: string;
  deadline: string; // ISO String
  priority: 'high' | 'medium' | 'low';
  estimatedDuration: number; // in hours
  actualDuration?: number; // in hours
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  focusLevel: 'high' | 'medium' | 'low';
  subtasks: SubTask[];
  status: 'todo' | 'in_progress' | 'completed' | 'skipped';
  executionOrder: number;
  scheduledTime: string | null; // ISO String or HH:MM format
  completedAt: string | null; // ISO String
  postponeCount: number;
  riskScore: number; // 0 - 100
  riskReason?: string;
  burnoutRisk?: 'low' | 'moderate' | 'high';
  bestTimeToWork?: string; // suggestion, e.g., "09:00 AM" or "Morning"
}

export interface ScheduleItem {
  id: string;
  time: string; // e.g., "08:00 AM - 09:00 AM" or "08:00"
  type: 'focus_session' | 'break' | 'meal' | 'exercise' | 'sleep' | 'leisure';
  title: string;
  description?: string;
  associatedTaskId?: string;
  energyRequired: 'high' | 'medium' | 'low';
  completed: boolean;
}

export interface DailyPlanner {
  date: string; // YYYY-MM-DD
  items: ScheduleItem[];
  regeneratedAt: string;
}

export interface ProcrastinationReport {
  taskId: string;
  taskName: string;
  postponeCount: number;
  behavioralAnalysis: string;
  coachingStyle: string;
  motivationalQuote: string;
  actionableSteps: string[];
  alternativeTime: string;
}

export interface DeadlineRisk {
  overallRiskScore: number; // 0 - 100
  probabilityOfMissList: { taskId: string; taskName: string; probability: number; reason: string }[];
  suggestedMitigations: string[];
  impossibleScheduleDetected: boolean;
  resolutionPlan?: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface StudyPlan {
  timeline: { topic: string; duration: string; focus: string }[];
  actionItems: string[];
  keyTopics: string[];
}

export interface StudyMaterial {
  id: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  uploadedAt: string;
  summary: string;
  notes: StudyNote[];
  flashcards: Flashcard[];
  quizzes: QuizQuestion[];
  plan: StudyPlan;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  goals: string[];
  workingHoursStart: string; // HH:MM
  workingHoursEnd: string; // HH:MM
  energyPreference: 'morning' | 'night' | 'flexible';
  focusDuration: number; // in minutes (Pomodoro)
  coachingStyle: 'tough_love' | 'nurturing' | 'analytical' | 'hyper_startup';
  xp: number;
  level: number;
  streak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  achievements: string[]; // List of unlocked achievement IDs
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string; // ISO string
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  unlockedAt?: string;
}
