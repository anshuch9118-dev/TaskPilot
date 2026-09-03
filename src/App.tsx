import React, { useState, useEffect } from 'react';
import { 
  isFirebaseConfigured, 
  listenToAuthChanges, 
  getLocalProfile, 
  saveLocalProfile, 
  getLocalTasks, 
  saveLocalTasks, 
  getLocalPlanners, 
  saveLocalPlanners, 
  getLocalStudies, 
  saveLocalStudies,
  logInUser,
  logOutUser,
  getLocalTasksForUser,
  saveLocalTasksForUser,
  getLocalPlannersForUser,
  saveLocalPlannersForUser,
  getLocalStudiesForUser,
  saveLocalStudiesForUser,
  registerUserWithEmail,
  loginUserWithEmail,
  db,
  auth
} from './lib/firebase';
import { 
  doc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot 
} from 'firebase/firestore';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import PlannerView from './components/PlannerView';
import TaskBreakdownView from './components/TaskBreakdownView';
import FocusCoachView from './components/FocusCoachView';
import StudyAssistantView from './components/StudyAssistantView';
import AnalyticsView from './components/AnalyticsView';
import ProfileView from './components/ProfileView';
import FloatingChat from './components/FloatingChat';
import { Task, UserProfile, ScheduleItem, StudyMaterial } from './types';
import { Sparkles, Key, Lock, AlertCircle, LogOut, Menu, Flame } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  
  // Core application States
  const [profile, setProfile] = useState<UserProfile>(getLocalProfile());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [studies, setStudies] = useState<StudyMaterial[]>([]);

  const [loading, setLoading] = useState(true);

  // Hook 1: Listen to auth changes and manage cloud synchronization
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubTasks: (() => void) | null = null;
    let unsubPlanners: (() => void) | null = null;
    let unsubStudies: (() => void) | null = null;

    const cleanUpFirestoreListeners = () => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubTasks) {
        unsubTasks();
        unsubTasks = null;
      }
      if (unsubPlanners) {
        unsubPlanners();
        unsubPlanners = null;
      }
      if (unsubStudies) {
        unsubStudies();
        unsubStudies = null;
      }
    };

    const unsubscribe = listenToAuthChanges((user) => {
      // Clean up previous listeners first if user changed
      cleanUpFirestoreListeners();

      setCurrentUser(user);
      if (user) {
        // Authenticated! Load data from Cloud or sync
        if (isFirebaseConfigured && db) {
          // Listen to Profile
          const profileRef = doc(db, 'users', user.uid);
          unsubProfile = onSnapshot(profileRef, (snapshot) => {
            if (snapshot.exists()) {
              setProfile(snapshot.data() as UserProfile);
            } else {
              // Create default profile in cloud
              const defProfile = { ...getLocalProfile(), uid: user.uid, email: user.email, displayName: user.displayName || "Hackathon Contender" };
              setDoc(profileRef, defProfile);
              setProfile(defProfile);
            }
          });

          // Listen to Tasks
          const tasksQuery = query(collection(db, 'users', user.uid, 'tasks'));
          unsubTasks = onSnapshot(tasksQuery, (snapshot) => {
            const list: Task[] = [];
            snapshot.forEach((d) => {
              list.push(d.data() as Task);
            });
            setTasks(list);
          });

          // Listen to Planners
          const plannerQuery = query(collection(db, 'users', user.uid, 'planners'));
          unsubPlanners = onSnapshot(plannerQuery, (snapshot) => {
            const list: ScheduleItem[] = [];
            snapshot.forEach((d) => {
              const pData = d.data();
              if (pData.items) {
                list.push(...pData.items);
              }
            });
            setScheduleItems(list);
          });

          // Listen to Studies
          const studyQuery = query(collection(db, 'users', user.uid, 'studies'));
          unsubStudies = onSnapshot(studyQuery, (snapshot) => {
            const list: StudyMaterial[] = [];
            snapshot.forEach((d) => {
              list.push(d.data() as StudyMaterial);
            });
            setStudies(list);
          });

          setLoading(false);
        } else {
          // Missing full Firebase config tokens - pull from LocalStorage
          setProfile(getLocalProfile());
          setTasks(getLocalTasksForUser(user.uid));
          setScheduleItems(getLocalPlannersForUser(user.uid)[0]?.items || []);
          setStudies(getLocalStudiesForUser(user.uid));
          setLoading(false);
        }
      } else {
        // Logged out / fallback to LocalStorage
        const defaultProfile = getLocalProfile();
        setProfile(defaultProfile);
        setTasks(getLocalTasksForUser(defaultProfile.uid));
        setScheduleItems(getLocalPlannersForUser(defaultProfile.uid)[0]?.items || []);
        setStudies(getLocalStudiesForUser(defaultProfile.uid));
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      cleanUpFirestoreListeners();
    };
  }, []);

  // Core Mutation Operations (supporting BOTH offline localStorage cache AND cloud firestore writes)
  const handleAddTask = async (task: Task) => {
    // Add to local state
    const newList = [...tasks, task];
    setTasks(newList);
    const uid = currentUser?.uid || profile.uid;
    saveLocalTasksForUser(uid, newList);

    // Save to Firestore if authenticated
    if (currentUser && isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'tasks', task.id), task);
      } catch (err) {
        console.error("Firestore Add Task Failed:", err);
      }
    }
  };

  const handleUpdateTask = async (task: Task) => {
    const newList = tasks.map(t => t.id === task.id ? task : t);
    setTasks(newList);
    const uid = currentUser?.uid || profile.uid;
    saveLocalTasksForUser(uid, newList);

    if (currentUser && isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'tasks', task.id), task);
      } catch (err) {
        console.error("Firestore Update Task Failed:", err);
      }
    }
  };

  const handleDeleteTask = async (id: string) => {
    const newList = tasks.filter(t => t.id !== id);
    setTasks(newList);
    const uid = currentUser?.uid || profile.uid;
    saveLocalTasksForUser(uid, newList);

    if (currentUser && isFirebaseConfigured && db) {
      try {
        // Delete
        const { deleteDoc, doc } = await import('firebase/firestore');
        await deleteDoc(doc(db, 'users', currentUser.uid, 'tasks', id));
      } catch (err) {
        console.error("Firestore Delete Task Failed:", err);
      }
    }
  };

  const handleSaveProfile = async (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    saveLocalProfile(updatedProfile);

    if (currentUser && isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid), updatedProfile);
      } catch (err) {
        console.error("Firestore Save Profile Failed:", err);
      }
    }
  };

  const handleAddStudy = async (study: StudyMaterial) => {
    const newList = [study, ...studies];
    setStudies(newList);
    const uid = currentUser?.uid || profile.uid;
    saveLocalStudiesForUser(uid, newList);

    if (currentUser && isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'studies', study.id), study);
      } catch (err) {
        console.error("Firestore Add Study Failed:", err);
      }
    }
  };

  const handleUpdateScheduleItems = async (items: ScheduleItem[]) => {
    setScheduleItems(items);
    
    const plannersObj = {
      date: new Date().toISOString().split('T')[0],
      regeneratedAt: new Date().toISOString(),
      items
    };
    const uid = currentUser?.uid || profile.uid;
    saveLocalPlannersForUser(uid, [plannersObj]);

    if (currentUser && isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'planners', 'today'), plannersObj);
      } catch (err) {
        console.error("Firestore Save Schedule Failed:", err);
      }
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center text-slate-800 font-sans">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Initialising TaskPilot Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex font-sans antialiased">
      
      {/* Mobile Top Header (only visible on mobile/tablet screens) */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white/95 border-b border-slate-200 backdrop-blur-md flex items-center justify-between px-4 z-30 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors focus:outline-none cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-lg flex items-center justify-center font-bold text-white text-xs shadow-xs">
              TP
            </div>
            <span className="font-display font-bold text-slate-900 text-sm">TaskPilot</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick streak badge for mobile */}
          <div className="flex items-center gap-1.5 bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500 animate-pulse" />
            <span>{profile.streak} Day Streak</span>
          </div>
        </div>
      </div>

      {/* Premium Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        profile={profile} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Floating Status Notification Header for Iframe Sandbox info */}
      <div className="fixed top-[72px] sm:top-4 right-4 z-30 flex items-center gap-3 bg-white/95 border border-slate-200 p-2 rounded-2xl shadow-md backdrop-blur-md text-[10px] sm:text-xs font-medium text-slate-700">
        {isFirebaseConfigured ? (
          <div className="flex items-center gap-1.5 text-emerald-700 font-bold font-mono text-[9px] sm:text-[10px] tracking-wider uppercase">
            <div className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-pulse" />
            <span>CLOUD SYNC</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-indigo-700 font-bold font-mono text-[9px] sm:text-[10px] tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-indigo-600" />
            <span>LOCAL SECURE</span>
          </div>
        )}

        <button 
          onClick={async () => {
            if (currentUser) {
              await logOutUser();
              setCurrentUser(null);
            } else {
              const user = await logInUser();
              setCurrentUser(user);
            }
          }}
          className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-xl font-bold uppercase tracking-wider text-[8px] sm:text-[9px] transition-colors cursor-pointer shadow-xs"
        >
          {currentUser ? "Sign Out" : "Google Connect"}
        </button>
      </div>

      {/* Primary tab routers */}
      <main className="flex-1 min-h-screen flex">
        {currentTab === 'dashboard' && (
          <DashboardView 
            tasks={tasks} 
            setTasks={setTasks}
            profile={profile} 
            setProfile={setProfile}
            onAddTask={handleAddTask} 
            onUpdateTask={handleUpdateTask} 
            onDeleteTask={handleDeleteTask}
            setCurrentTab={setCurrentTab}
          />
        )}

        {currentTab === 'planner' && (
          <PlannerView 
            tasks={tasks} 
            setTasks={setTasks}
            profile={profile} 
            scheduleItems={scheduleItems}
            setScheduleItems={handleUpdateScheduleItems}
            onUpdateTask={handleUpdateTask}
          />
        )}

        {currentTab === 'tasks' && (
          <TaskBreakdownView 
            tasks={tasks} 
            setTasks={setTasks}
            profile={profile}
            onUpdateTask={handleUpdateTask} 
            onDeleteTask={handleDeleteTask} 
          />
        )}

        {currentTab === 'focus' && (
          <FocusCoachView 
            tasks={tasks} 
            profile={profile} 
            setProfile={setProfile}
            onUpdateTask={handleUpdateTask} 
          />
        )}

        {currentTab === 'study' && (
          <StudyAssistantView 
            studies={studies} 
            setStudies={setStudies}
            onAddStudy={handleAddStudy} 
          />
        )}

        {currentTab === 'analytics' && (
          <AnalyticsView 
            tasks={tasks} 
            profile={profile} 
          />
        )}

        {currentTab === 'profile' && (
          <ProfileView 
            profile={profile} 
            setProfile={setProfile}
            onSaveProfile={handleSaveProfile} 
            currentUser={currentUser}
            onLogIn={async () => {
              try {
                const user = await logInUser();
                setCurrentUser(user);
              } catch (err) {
                console.error("Google Sign-In Failed:", err);
                alert("Sign-In failed or was closed. Using local secure storage fallback.");
              }
            }}
            onLogOut={async () => {
              await logOutUser();
              setCurrentUser(null);
            }}
            isFirebaseConfigured={isFirebaseConfigured}
          />
        )}
      </main>

      {/* Floating Smart Context Assistant chat */}
      <FloatingChat tasks={tasks} profile={profile} />

    </div>
  );
}
