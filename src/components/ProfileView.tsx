import React, { useState, useEffect } from 'react';
import { 
  User, 
  Sparkles, 
  Clock, 
  Zap, 
  Heart, 
  ShieldAlert, 
  Coffee, 
  Target, 
  Plus, 
  X,
  Lock,
  LogIn,
  UserPlus,
  LogOut,
  Users,
  RefreshCw
} from 'lucide-react';
import { UserProfile } from '../types';
import { registerUserWithEmail, loginUserWithEmail } from '../lib/firebase';

interface ProfileViewProps {
  profile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  onSaveProfile: (profile: UserProfile) => void;
  currentUser: any;
  onLogIn: () => Promise<void>;
  onLogOut: () => Promise<void>;
  isFirebaseConfigured: boolean;
}

const DEFAULT_MOCK_PROFILES: UserProfile[] = [
  {
    uid: 'sandbox_user_id',
    email: 'anshuch9118@gmail.com',
    displayName: 'Anshu // Hackathon Contender',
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
  },
  {
    uid: 'local_user_crammer',
    email: 'marcus@stanford.edu',
    displayName: 'Marcus // Finals Crammer',
    goals: ['Cram CS224N NLP', 'Submit DBMS Project', 'Sleep 6 Hours'],
    workingHoursStart: '09:00',
    workingHoursEnd: '23:00',
    energyPreference: 'night',
    focusDuration: 45,
    coachingStyle: 'tough_love',
    xp: 450,
    level: 2,
    streak: 5,
    lastActiveDate: new Date().toISOString().split('T')[0],
    achievements: ['welcome_onboard']
  },
  {
    uid: 'local_user_hacker',
    email: 'chloe@ycomb.co',
    displayName: 'Chloe // AI Startup Hacker',
    goals: ['Pitch to VCs', 'Build Gemini Agents', 'Launch on ProductHunt'],
    workingHoursStart: '07:00',
    workingHoursEnd: '19:00',
    energyPreference: 'morning',
    focusDuration: 30,
    coachingStyle: 'hyper_startup',
    xp: 900,
    level: 3,
    streak: 12,
    lastActiveDate: new Date().toISOString().split('T')[0],
    achievements: ['welcome_onboard', 'first_milestone', 'hustle_king']
  }
];

export default function ProfileView({ 
  profile, 
  setProfile, 
  onSaveProfile,
  currentUser,
  onLogIn,
  onLogOut,
  isFirebaseConfigured
}: ProfileViewProps) {
  // Local switching & registration state
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  
  // Sign up inputs
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [studentPersona, setStudentPersona] = useState<'crammer' | 'procrastinator' | 'hacker'>('crammer');

  // Sign in inputs
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load and manage local profiles list
  useEffect(() => {
    const cached = localStorage.getItem('v2s_profiles_list');
    if (cached) {
      setProfiles(JSON.parse(cached));
    } else {
      localStorage.setItem('v2s_profiles_list', JSON.stringify(DEFAULT_MOCK_PROFILES));
      setProfiles(DEFAULT_MOCK_PROFILES);
    }
  }, []);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [workingHoursStart, setWorkingHoursStart] = useState(profile.workingHoursStart);
  const [workingHoursEnd, setWorkingHoursEnd] = useState(profile.workingHoursEnd);
  const [focusDuration, setFocusDuration] = useState(profile.focusDuration);
  const [energyPreference, setEnergyPreference] = useState(profile.energyPreference);
  const [coachingStyle, setCoachingStyle] = useState(profile.coachingStyle);
  
  // Custom Goals list
  const [newGoal, setNewGoal] = useState('');
  const [goals, setGoals] = useState<string[]>(profile.goals || []);

  // Update form values when active profile changes
  useEffect(() => {
    setDisplayName(profile.displayName);
    setWorkingHoursStart(profile.workingHoursStart);
    setWorkingHoursEnd(profile.workingHoursEnd);
    setFocusDuration(profile.focusDuration);
    setEnergyPreference(profile.energyPreference);
    setCoachingStyle(profile.coachingStyle);
    setGoals(profile.goals || []);
  }, [profile]);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.trim()) return;
    setGoals([...goals, newGoal.trim()]);
    setNewGoal('');
  };

  const handleRemoveGoal = (index: number) => {
    setGoals(goals.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const updated: UserProfile = {
      ...profile,
      displayName,
      workingHoursStart,
      workingHoursEnd,
      focusDuration,
      energyPreference,
      coachingStyle,
      goals
    };
    onSaveProfile(updated);
    
    // Also save back to local profiles list cache
    const updatedList = profiles.map(p => p.uid === profile.uid ? updated : p);
    setProfiles(updatedList);
    localStorage.setItem('v2s_profiles_list', JSON.stringify(updatedList));

    alert("💾 Settings synchronized and locked!");
  };

  // Handle Email & Password Register/SignUp
  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName.trim() || !signupEmail.trim() || !signupPassword.trim()) {
      alert("Please fill out name, email, and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await registerUserWithEmail(signupEmail.trim(), signupPassword, signupName.trim());
      
      const newProf: UserProfile = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        goals: ['Deconstruct study plans', 'Beat clashing deadlines', 'Master TaskPilot'],
        workingHoursStart: studentPersona === 'hacker' ? '07:00' : '09:00',
        workingHoursEnd: studentPersona === 'crammer' ? '23:00' : '18:00',
        energyPreference: studentPersona === 'crammer' ? 'night' : 'morning',
        focusDuration: studentPersona === 'crammer' ? 45 : studentPersona === 'procrastinator' ? 20 : 30,
        coachingStyle: studentPersona === 'crammer' ? 'tough_love' : studentPersona === 'procrastinator' ? 'nurturing' : 'hyper_startup',
        xp: 100,
        level: 1,
        streak: 1,
        lastActiveDate: new Date().toISOString().split('T')[0],
        achievements: ['welcome_onboard']
      };

      const updatedList = [...profiles.filter(p => p.email.toLowerCase() !== signupEmail.toLowerCase()), newProf];
      setProfiles(updatedList);
      localStorage.setItem('v2s_profiles_list', JSON.stringify(updatedList));

      setProfile(newProf);
      onSaveProfile(newProf);

      setSignupName('');
      setSignupEmail('');
      setSignupPassword('');
      alert(`🎉 Account successfully registered! Welcome to TaskPilot, ${user.displayName}!`);
    } catch (err: any) {
      alert(`Error during sign up: ${err.message || err}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Email & Password Sign In
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signinEmail.trim() || !signinPassword) {
      alert("Please fill out email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await loginUserWithEmail(signinEmail.trim(), signinPassword);
      
      let matchedProf = profiles.find(p => p.uid === user.uid || p.email.toLowerCase() === signinEmail.toLowerCase());
      if (!matchedProf) {
        matchedProf = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'TaskPilot Student',
          goals: ['Master TaskPilot', 'Complete assignment before deadline'],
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
        const updatedList = [...profiles, matchedProf];
        setProfiles(updatedList);
        localStorage.setItem('v2s_profiles_list', JSON.stringify(updatedList));
      }

      setProfile(matchedProf);
      onSaveProfile(matchedProf);

      setSigninEmail('');
      setSigninPassword('');
      alert(`⚡ Successfully signed in! Active session: ${matchedProf.displayName}`);
    } catch (err: any) {
      alert(`Error during sign in: ${err.message || err}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Local Switch/Login
  const handleLocalSwitch = (uid: string) => {
    const target = profiles.find(p => p.uid === uid);
    if (target) {
      setProfile(target);
      onSaveProfile(target);
      alert(`⚡ Switched session to: ${target.displayName}`);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 lg:pl-88 relative overflow-hidden font-sans">
      {/* Ambient Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-96 h-96 bg-indigo-100/50 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-cyan-100/40 blur-[120px] rounded-full"></div>
      </div>
      
      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">Security & Tone // Cognitive Profile Controls</span>
          <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Profile & Coaching Styles</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium font-sans">Fine-tune your working rhythms, register custom accounts, or switch student personas instantly.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Form options & Login portal */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* INTERACTIVE STUDENT REGISTRATION & LOGIN PORTAL */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 p-6 rounded-3xl space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-950 flex items-center gap-1.5 font-mono">
                <Users className="w-4.5 h-4.5 text-indigo-600" />
                Student Portal // Active Sessions
              </h2>
              
              <div className="flex bg-slate-200/60 p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setActiveTab('signin')}
                  className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'signin' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => setActiveTab('signup')}
                  className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'signup' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {activeTab === 'signin' ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 leading-normal">
                  Switch between custom student accounts instantly to load clashing deadlines, study goals, and unique focus settings.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Select Registered Student Account</label>
                    <select
                      value={profile.uid}
                      onChange={(e) => handleLocalSwitch(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 shadow-2xs"
                    >
                      {profiles.map(p => (
                        <option key={p.uid} value={p.uid}>
                          {p.displayName} ({p.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-2">
                    {/* Google Cloud auth toggle */}
                    <button
                      onClick={currentUser ? onLogOut : onLogIn}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] uppercase tracking-wider p-3.5 rounded-2xl transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      {currentUser ? (
                        <>
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Disconnect Cloud</span>
                        </>
                      ) : (
                        <>
                          <LogIn className="w-3.5 h-3.5" />
                          <span>Google Cloud Connect</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-200/60 pt-4 mt-2">
                  <span className="text-[10px] font-bold uppercase font-mono tracking-wider text-indigo-700 block mb-3">Or Authenticate with Email & Password</span>
                  <form onSubmit={handleEmailSignIn} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                      <label className="text-[9px] font-bold uppercase font-mono tracking-wider text-slate-500">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="email@example.com"
                        value={signinEmail}
                        onChange={(e) => setSigninEmail(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-xs text-slate-800 mt-1 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold uppercase font-mono tracking-wider text-slate-500">Password</label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={signinPassword}
                        onChange={(e) => setSigninPassword(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-xs text-slate-800 mt-1 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-[10px] uppercase tracking-wider p-3 rounded-2xl transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Signing In...' : 'Email Sign In'}</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEmailSignUp} className="space-y-4">
                <p className="text-xs text-slate-600 leading-normal">
                  Register a new student profile. Personas automatically lock preset deep work durations and Gemini coaching styles.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Display Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Liam Henderson"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Email Address</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. liam@college.edu"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Password</label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Student Persona Preset</label>
                    <select
                      value={studentPersona}
                      onChange={(e) => setStudentPersona(e.target.value as any)}
                      className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 shadow-2xs"
                    >
                      <option value="crammer">Finals Crammer (45m Focus // Tough Love)</option>
                      <option value="procrastinator">Chronic Procrastinator (20m Focus // Nurturing)</option>
                      <option value="hacker">AI Startup Hacker (30m Focus // Extreme Hustle)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-[10px] uppercase tracking-wider px-6 py-3.5 rounded-2xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmitting ? 'Registering...' : 'Register & Switch Account'}</span>
                </button>
              </form>
            )}
          </div>

          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl space-y-6 shadow-xs">
            
            {/* Identity section */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-4 flex items-center gap-1.5 font-mono">
                <User className="w-4.5 h-4.5 text-indigo-600" />
                Human Identity Settings
              </h3>
              <div>
                <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Active Profile Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition mt-1.5"
                />
              </div>
            </div>

            {/* Cognitive Schedule */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-4 flex items-center gap-1.5 font-mono">
                <Clock className="w-4.5 h-4.5 text-indigo-600" />
                Cognitive Schedule Blocks
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Daily Core Work Starts</label>
                  <input
                    type="time"
                    value={workingHoursStart}
                    onChange={(e) => setWorkingHoursStart(e.target.value)}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Daily Core Work Ends</label>
                  <input
                    type="time"
                    value={workingHoursEnd}
                    onChange={(e) => setWorkingHoursEnd(e.target.value)}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Focus Preferences */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-4 flex items-center gap-1.5 font-mono">
                <Zap className="w-4.5 h-4.5 text-indigo-600" />
                Focus Metrics
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Optimal Focus Duration (Mins)</label>
                  <input
                    type="number"
                    value={focusDuration}
                    onChange={(e) => setFocusDuration(parseInt(e.target.value) || 25)}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase font-mono tracking-wider text-slate-500">Daily Peak Energy Preference</label>
                  <select
                    value={energyPreference}
                    onChange={(e) => setEnergyPreference(e.target.value as 'morning' | 'night' | 'flexible')}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 text-sm text-slate-800 mt-1.5 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="morning">Morning peak (08:00 AM - 12:00 PM)</option>
                    <option value="flexible">Flexible / Afternoon peak (12:00 PM - 05:00 PM)</option>
                    <option value="night">Night owl (08:00 PM - 12:00 AM)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Coaching style cards */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5 font-mono">
                <Heart className="w-4.5 h-4.5 text-indigo-600" />
                Gemini AI Coaching Style
              </h3>
              <p className="text-xs text-slate-500 mb-4">Choose how Gemini should talk, encouragement triggers, or voice style in focus session coaching.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {([
                  { id: 'tough_love' as const, title: 'Tough Love Coach', icon: ShieldAlert, desc: 'Zero excuses, direct alerts, high-discipline behavioral triggers.' },
                  { id: 'nurturing' as const, title: 'Empathic Supporter', icon: Heart, desc: 'Encouraging reinforcement, soft reminders, stress validation plans.' },
                  { id: 'analytical' as const, title: 'Behavioral Scientist', icon: Coffee, desc: 'Deconstructive data analytics, cognitive tips, structured milestones.' },
                  { id: 'hyper_startup' as const, title: 'Hyper-Startup Founder', icon: Sparkles, desc: 'Extreme high-energy, motivational soundboards, hustle multipliers.' },
                ]).map((style) => {
                  const Icon = style.icon;
                  const isSelected = coachingStyle === style.id;
                  return (
                    <button
                      type="button"
                      key={style.id}
                      onClick={() => setCoachingStyle(style.id)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-indigo-50/70 border-indigo-500 text-indigo-950 shadow-xs' 
                          : 'bg-slate-50/60 border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100/50'
                      }`}
                    >
                      <Icon className={`w-5 h-5 mb-2 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <div className="font-bold text-xs text-slate-900">{style.title}</div>
                      <p className="text-[10px] text-slate-500 leading-normal mt-1">{style.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit button */}
            <div className="pt-4 border-t border-slate-200">
              <button
                onClick={handleSave}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] uppercase tracking-wider px-6 py-3.5 rounded-2xl transition shadow-xs cursor-pointer"
              >
                Save Cognitive Preferences
              </button>
            </div>

          </div>
        </div>

        {/* Right Col: Custom Goals mapping */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5 font-mono">
              <Target className="w-4.5 h-4.5 text-indigo-600" />
              Active Goals & Ambitions
            </h2>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">Establishing core ambitions keeps your schedule focused. Gemini leverages these when optimizing task categories.</p>

            {/* Add Goal Form */}
            <form onSubmit={handleAddGoal} className="flex gap-2 mb-4">
              <input
                type="text"
                required
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                placeholder="e.g. Ace Machine Learning Exam"
                className="flex-1 bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white p-3.5 rounded-2xl transition flex items-center justify-center font-bold cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4 text-white" />
              </button>
            </form>

            {/* Goals list */}
            {goals.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-4 font-medium">No ambitions registered yet.</p>
            ) : (
              <div className="space-y-2">
                {goals.map((g, index) => (
                  <div key={index} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs text-slate-800">
                    <span className="truncate pr-2 font-medium">{g}</span>
                    <button
                      onClick={() => handleRemoveGoal(index)}
                      className="text-slate-400 hover:text-red-500 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Secure Sandbox Token Panel */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5 font-mono">
              <Lock className="w-4.5 h-4.5 text-slate-500" />
              Secure Token Locker
            </h2>
            <p className="text-[10px] text-slate-500 leading-normal mb-4">
              All Gemini API keys are retrieved server-side from your Google AI Studio Secrets container. Never hardcoded, never leaked.
            </p>
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-[9px] text-slate-600 font-mono text-center tracking-wider uppercase font-bold">
              STATUS: SECURED VIA CLOUD RUN ENV
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
