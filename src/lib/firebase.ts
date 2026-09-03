import { initializeApp, getApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Detect if Firebase is configured
export const isFirebaseConfigured = !!(firebaseConfig && firebaseConfig.apiKey);

let app: any = null;
let db: any = null;
let auth: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);

    // Test connection to Firestore server as mandated by the firebase-integration skill
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('client is offline')) {
          console.warn("Please check your Firebase configuration: Firestore client is offline.");
        }
      }
    };
    testConnection();
  } catch (err) {
    console.error("Firebase Initialization Failed:", err);
  }
}

export { db, auth };

// Structured Firestore error logger and interceptor
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid || null,
      email: currentUser?.email || null,
      emailVerified: currentUser?.emailVerified || null,
      isAnonymous: currentUser?.isAnonymous || null,
      tenantId: currentUser?.tenantId || null,
      providerInfo: currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Hardened Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Simulated Local Database State for Sandbox (Mock mode when Firebase config is missing)
const LOCAL_STORAGE_KEYS = {
  PROFILE: 'v2s_profile',
  TASKS: 'v2s_tasks',
  CHATS: 'v2s_chats',
  PLANNERS: 'v2s_planners',
  STUDIES: 'v2s_studies'
};

const DEFAULT_PROFILE = {
  uid: 'sandbox_user_id',
  email: 'anshuch9118@gmail.com',
  displayName: 'Hackathon Contender',
  goals: ['Revise DBMS', 'A+ AI Grade', 'Master TaskPilot', 'Exercise Daily'],
  workingHoursStart: '08:00',
  workingHoursEnd: '18:00',
  energyPreference: 'morning',
  focusDuration: 25,
  coachingStyle: 'tough_love',
  xp: 150,
  level: 1,
  streak: 3,
  lastActiveDate: new Date().toISOString().split('T')[0],
  achievements: ['welcome_onboard', 'first_milestone']
};

export const getLocalProfile = (): any => {
  const cached = localStorage.getItem(LOCAL_STORAGE_KEYS.PROFILE);
  if (cached) return JSON.parse(cached);
  localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_PROFILE));
  return DEFAULT_PROFILE;
};

export const saveLocalProfile = (profile: any) => {
  localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(profile));
};

export const getLocalTasks = (): any[] => {
  const cached = localStorage.getItem(LOCAL_STORAGE_KEYS.TASKS);
  if (cached) return JSON.parse(cached);
  const defaultTasks = [
    {
      id: 'task_1',
      userId: 'sandbox_user_id',
      name: 'Revise DBMS syllabus & practice SQL queries',
      deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // tomorrow
      priority: 'high',
      estimatedDuration: 2,
      category: 'Exam',
      difficulty: 'medium',
      focusLevel: 'high',
      status: 'todo',
      executionOrder: 1,
      scheduledTime: null,
      completedAt: null,
      postponeCount: 0,
      riskScore: 25,
      subtasks: [
        { id: 'sub_1', name: 'Study ER diagrams', estimatedTime: 30, priority: 'high', completed: false },
        { id: 'sub_2', name: 'Practice outer join & aggregate queries', estimatedTime: 45, priority: 'high', completed: false },
        { id: 'sub_3', name: 'Revise normalization forms (1NF, 2NF, 3NF, BCNF)', estimatedTime: 45, priority: 'medium', completed: false }
      ]
    },
    {
      id: 'task_2',
      userId: 'sandbox_user_id',
      name: 'Complete Machine Learning Classifier Assignment',
      deadline: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), // day after tomorrow
      priority: 'high',
      estimatedDuration: 4,
      category: 'Assignment',
      difficulty: 'hard',
      focusLevel: 'high',
      status: 'todo',
      executionOrder: 2,
      scheduledTime: null,
      completedAt: null,
      postponeCount: 1,
      riskScore: 60,
      subtasks: [
        { id: 'sub_4', name: 'Research SVM hyper-parameters', estimatedTime: 60, priority: 'medium', completed: false },
        { id: 'sub_5', name: 'Write classification script in Python', estimatedTime: 120, priority: 'high', completed: false },
        { id: 'sub_6', name: 'Generate confusion matrix & write report', estimatedTime: 60, priority: 'low', completed: false }
      ]
    },
    {
      id: 'task_3',
      userId: 'sandbox_user_id',
      name: 'Revise DSA Graph algorithms & BFS/DFS problems',
      deadline: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
      priority: 'medium',
      estimatedDuration: 3,
      category: 'Project',
      difficulty: 'hard',
      focusLevel: 'high',
      status: 'todo',
      executionOrder: 3,
      scheduledTime: null,
      completedAt: null,
      postponeCount: 0,
      riskScore: 30,
      subtasks: []
    }
  ];
  localStorage.setItem(LOCAL_STORAGE_KEYS.TASKS, JSON.stringify(defaultTasks));
  return defaultTasks;
};

export const saveLocalTasks = (tasks: any[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEYS.TASKS, JSON.stringify(tasks));
};

export const getLocalChats = (): any[] => {
  const cached = localStorage.getItem(LOCAL_STORAGE_KEYS.CHATS);
  return cached ? JSON.parse(cached) : [
    {
      id: 'chat_init',
      role: 'model',
      text: "👋 Welcome! I am your Last-Minute Life Saver AI coach. Enter your busy list of assignments, exams, or meetings, and I will extract everything, break down steps, and design an impossible-proof daily focus schedule for you!",
      timestamp: new Date().toISOString()
    }
  ];
};

export const saveLocalChats = (chats: any[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEYS.CHATS, JSON.stringify(chats));
};

export const getLocalPlanners = (): any[] => {
  const cached = localStorage.getItem(LOCAL_STORAGE_KEYS.PLANNERS);
  if (cached) return JSON.parse(cached);
  const defaultPlanner = [
    {
      date: new Date().toISOString().split('T')[0],
      regeneratedAt: new Date().toISOString(),
      items: [
        { id: 'sch_1', time: '08:00 AM - 08:30 AM', type: 'meal', title: 'Healthy Breakfast', description: 'Fuel up for the high priority DBMS revision task', energyRequired: 'low', completed: true },
        { id: 'sch_2', time: '08:30 AM - 10:30 AM', type: 'focus_session', title: 'Focus: Revise DBMS syllabus', description: 'Revise ER diagrams and SQL joins', associatedTaskId: 'task_1', energyRequired: 'high', completed: false },
        { id: 'sch_3', time: '10:30 AM - 10:45 AM', type: 'break', title: 'Quick Coffee Break', description: 'Walk around, stretch', energyRequired: 'low', completed: false },
        { id: 'sch_4', time: '10:45 AM - 12:45 PM', type: 'focus_session', title: 'Focus: Complete ML Classifier', description: 'Write Python classifier script', associatedTaskId: 'task_2', energyRequired: 'high', completed: false },
        { id: 'sch_5', time: '12:45 PM - 01:30 PM', type: 'meal', title: 'Lunch & Reset', description: 'Disconnect from screen', energyRequired: 'low', completed: false },
        { id: 'sch_6', time: '01:30 PM - 03:30 PM', type: 'focus_session', title: 'Focus: ML Classifier Assignment', description: 'Confusion matrix & report writing', associatedTaskId: 'task_2', energyRequired: 'medium', completed: false },
        { id: 'sch_7', time: '03:30 PM - 04:00 PM', type: 'exercise', title: 'Afternoon Power Walk', description: 'Clear head, get blood flowing', energyRequired: 'low', completed: false },
        { id: 'sch_8', time: '04:00 PM - 06:00 PM', type: 'focus_session', title: 'Focus: Revise DSA Graph algorithms', description: 'BFS/DFS coding practice', associatedTaskId: 'task_3', energyRequired: 'high', completed: false }
      ]
    }
  ];
  localStorage.setItem(LOCAL_STORAGE_KEYS.PLANNERS, JSON.stringify(defaultPlanner));
  return defaultPlanner;
};

export const saveLocalPlanners = (planners: any[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEYS.PLANNERS, JSON.stringify(planners));
};

export const getLocalStudies = (): any[] => {
  const cached = localStorage.getItem(LOCAL_STORAGE_KEYS.STUDIES);
  return cached ? JSON.parse(cached) : [];
};

export const saveLocalStudies = (studies: any[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEYS.STUDIES, JSON.stringify(studies));
};

// USER-SCOPED STORAGE HELPERS FOR ACCOUNT HISTORY
export const getLocalTasksForUser = (uid: string): any[] => {
  const cached = localStorage.getItem(`taskpilot_tasks_${uid}`);
  if (cached) return JSON.parse(cached);
  const defaultTasks = getLocalTasks();
  localStorage.setItem(`taskpilot_tasks_${uid}`, JSON.stringify(defaultTasks));
  return defaultTasks;
};

export const saveLocalTasksForUser = (uid: string, tasks: any[]) => {
  localStorage.setItem(`taskpilot_tasks_${uid}`, JSON.stringify(tasks));
};

export const getLocalPlannersForUser = (uid: string): any[] => {
  const cached = localStorage.getItem(`taskpilot_planners_${uid}`);
  if (cached) return JSON.parse(cached);
  const defaultPlanners = getLocalPlanners();
  localStorage.setItem(`taskpilot_planners_${uid}`, JSON.stringify(defaultPlanners));
  return defaultPlanners;
};

export const saveLocalPlannersForUser = (uid: string, planners: any[]) => {
  localStorage.setItem(`taskpilot_planners_${uid}`, JSON.stringify(planners));
};

export const getLocalStudiesForUser = (uid: string): any[] => {
  const cached = localStorage.getItem(`taskpilot_studies_${uid}`);
  if (cached) return JSON.parse(cached);
  const defaultStudies = getLocalStudies();
  localStorage.setItem(`taskpilot_studies_${uid}`, JSON.stringify(defaultStudies));
  return defaultStudies;
};

export const saveLocalStudiesForUser = (uid: string, studies: any[]) => {
  localStorage.setItem(`taskpilot_studies_${uid}`, JSON.stringify(studies));
};

export const getLocalChatsForUser = (uid: string): any[] => {
  const cached = localStorage.getItem(`taskpilot_chats_${uid}`);
  if (cached) return JSON.parse(cached);
  const defaultChats = getLocalChats();
  localStorage.setItem(`taskpilot_chats_${uid}`, JSON.stringify(defaultChats));
  return defaultChats;
};

export const saveLocalChatsForUser = (uid: string, chats: any[]) => {
  localStorage.setItem(`taskpilot_chats_${uid}`, JSON.stringify(chats));
};

// Active offline listener tracking
let activeLocalUserListener: ((user: any) => void) | null = null;

// Unified Auth Operations (dynamically selecting cloud firebase vs local fallback)
export const logInUser = async () => {
  if (isFirebaseConfigured && auth) {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } else {
    const defaultUser = getLocalProfile();
    return {
      uid: defaultUser.uid,
      email: defaultUser.email,
      displayName: defaultUser.displayName,
      photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${defaultUser.uid}`
    };
  }
};

export const registerUserWithEmail = async (email: string, password: string, displayName: string) => {
  if (isFirebaseConfigured && auth) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName });
    return result.user;
  } else {
    const cached = localStorage.getItem('v2s_profiles_list');
    const profiles = cached ? JSON.parse(cached) : [];
    
    // Check if email already registered
    const exists = profiles.some((p: any) => p.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      throw new Error("This email is already registered.");
    }

    const uid = `local_user_${Date.now()}`;
    const newProf = {
      uid,
      email: email.trim(),
      displayName: displayName.trim(),
      password: password,
      goals: ['Deconstruct study plans', 'Beat clashing deadlines', 'Master TaskPilot'],
      workingHoursStart: '09:00',
      workingHoursEnd: '18:00',
      energyPreference: 'morning',
      focusDuration: 25,
      coachingStyle: 'tough_love',
      xp: 100,
      level: 1,
      streak: 1,
      lastActiveDate: new Date().toISOString().split('T')[0],
      achievements: ['welcome_onboard']
    };

    const newList = [...profiles, newProf];
    localStorage.setItem('v2s_profiles_list', JSON.stringify(newList));
    localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(newProf));
    
    const userPayload = {
      uid: newProf.uid,
      email: newProf.email,
      displayName: newProf.displayName,
      photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${newProf.uid}`
    };
    
    if (activeLocalUserListener) {
      activeLocalUserListener(userPayload);
    }
    return userPayload;
  }
};

export const loginUserWithEmail = async (email: string, password: string) => {
  if (isFirebaseConfigured && auth) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  } else {
    const cached = localStorage.getItem('v2s_profiles_list');
    const profiles = cached ? JSON.parse(cached) : [];
    
    const target = profiles.find((p: any) => p.email.toLowerCase() === email.toLowerCase());
    if (!target) {
      throw new Error("User with this email does not exist.");
    }
    
    if (target.password && target.password !== password) {
      throw new Error("Incorrect password. Please try again.");
    }
    
    // Save to active profile key
    localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(target));
    
    const userPayload = {
      uid: target.uid,
      email: target.email,
      displayName: target.displayName,
      photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${target.uid}`
    };
    
    if (activeLocalUserListener) {
      activeLocalUserListener(userPayload);
    }
    return userPayload;
  }
};

export const logOutUser = async () => {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  } else {
    // Clear current active user back to default profile
    const cached = localStorage.getItem('v2s_profiles_list');
    const profiles = cached ? JSON.parse(cached) : [];
    if (profiles.length > 0) {
      const sandboxUser = profiles[0];
      localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(sandboxUser));
      if (activeLocalUserListener) {
        activeLocalUserListener({
          uid: sandboxUser.uid,
          email: sandboxUser.email,
          displayName: sandboxUser.displayName,
          photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${sandboxUser.uid}`
        });
      }
    }
  }
};

export const listenToAuthChanges = (callback: (user: any) => void) => {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        callback({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.uid}`
        });
      } else {
        callback(null);
      }
    });
  } else {
    activeLocalUserListener = callback;
    const activeProf = getLocalProfile();
    callback({
      uid: activeProf.uid,
      email: activeProf.email,
      displayName: activeProf.displayName,
      photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${activeProf.uid}`
    });
    return () => {
      activeLocalUserListener = null;
    };
  }
};
