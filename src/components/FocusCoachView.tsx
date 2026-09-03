import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Bot, 
  Compass, 
  Award, 
  Zap, 
  Check, 
  Moon, 
  CloudRain, 
  TreePine, 
  Coffee,
  X,
  Volume1,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Task, UserProfile } from '../types';
import { speakTextWithAI } from '../lib/api';

interface FocusCoachViewProps {
  tasks: Task[];
  profile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  onUpdateTask: (task: Task) => void;
}

export default function FocusCoachView({ 
  tasks, 
  profile, 
  setProfile,
  onUpdateTask 
}: FocusCoachViewProps) {
  const activeTasks = tasks.filter(t => t.status !== 'completed');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(activeTasks[0]?.id || '');
  const [timeRemaining, setTimeRemaining] = useState(profile.focusDuration * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [focusStage, setFocusStage] = useState<'work' | 'break'>('work');
  const [isZenMode, setIsZenMode] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSoundscape, setActiveSoundscape] = useState<string | null>(null);

  // Speech voice coach
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [aiSpeechQuote, setAiSpeechQuote] = useState("Let's focus. No notifications, no panic. Just progress.");

  // Web Speech synthesis fallback (so it runs perfectly if there are API limits)
  const speakQuoteNatively = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFetchAiMotivation = async () => {
    setIsSynthesizing(true);
    try {
      const selectedTaskObj = tasks.find(t => t.id === selectedTaskId);
      const styleText = {
        tough_love: "Tough Love, direct, zero excuses style",
        nurturing: "Warm, compassionate, validation style",
        analytical: "Logical behavior scientist style",
        hyper_startup: "Super high energy Y-Combinator founder style"
      }[profile.coachingStyle as 'tough_love'|'nurturing'|'analytical'|'hyper_startup'] || "motivational";

      const promptText = `Provide a single, short, 15-word highly immersive motivational quote for focusing on "${selectedTaskObj?.name || 'productivity'}". Style: ${styleText}.`;
      
      // Attempt TTS from Gemini
      const base64Audio = await speakTextWithAI(promptText);
      if (base64Audio) {
        // Play base64 audio PCM block
        const audioSrc = `data:audio/mp3;base64,${base64Audio}`;
        const audio = new Audio(audioSrc);
        audio.play();
        setAiSpeechQuote("Listening to Gemini Voice coach...");
      } else {
        // Fallback
        speakQuoteNatively(promptText);
      }
    } catch (err) {
      // Graceful fallback to client synthesis
      const quotes = [
        "Focus on the work in front of you. The deadline is tomorrow; panic is not an option.",
        "Take it step by step. Complete one subtask, gather 100 XP, and keep momentum going.",
        "You are building a startup-grade product. Make every focus session count."
      ];
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      setAiSpeechQuote(randomQuote);
      speakQuoteNatively(randomQuote);
    } finally {
      setIsSynthesizing(false);
    }
  };

  // Timer intervals
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleStageCompleted();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, focusStage]);

  const handleStageCompleted = () => {
    setIsTimerRunning(false);
    if (focusStage === 'work') {
      alert("🔔 Pomodoro completed! Incredible work. Take a well-deserved break.");
      setFocusStage('break');
      setTimeRemaining(5 * 60); // 5 min break

      // Reward XP for focus completion
      setProfile(prev => ({
        ...prev,
        xp: prev.xp + 250,
        level: Math.floor((prev.xp + 250) / 1000) + 1
      }));
    } else {
      alert("🔔 Break ended! Time to crush goals again.");
      setFocusStage('work');
      setTimeRemaining(profile.focusDuration * 60);
    }
  };

  // Audio elements for Soundscapes
  const synthOscRef = useRef<any>(null);
  const audioContextRef = useRef<any>(null);

  const startWhiteNoiseSynth = () => {
    if (typeof window !== 'undefined' && 'AudioContext' in window) {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;
      
      const bufferSize = 2 * audioCtx.sampleRate;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      
      const whiteNoise = audioCtx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400; // Brown noise style low-pass filter
      
      whiteNoise.connect(filter);
      filter.connect(audioCtx.destination);
      whiteNoise.start();
      synthOscRef.current = whiteNoise;
    }
  };

  const handleSoundscapeToggle = (scape: string) => {
    if (activeSoundscape === scape) {
      if (synthOscRef.current) {
        try { synthOscRef.current.stop(); } catch(e){}
        synthOscRef.current = null;
      }
      setActiveSoundscape(null);
    } else {
      // stop previous
      if (synthOscRef.current) {
        try { synthOscRef.current.stop(); } catch(e){}
      }
      setActiveSoundscape(scape);
      startWhiteNoiseSynth();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`flex-1 bg-slate-50 min-h-screen text-slate-800 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 ${isZenMode ? 'lg:pl-8' : 'lg:pl-88'} transition-all duration-500 relative overflow-hidden font-sans`}>
      {/* Ambient Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-100/50 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-sky-100/50 blur-[120px] rounded-full"></div>
      </div>

      {/* Top Header Row */}
      {!isZenMode && (
        <div className="relative z-10 flex justify-between items-center mb-12">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-mono font-bold">Flow Optimization // Zen Sandbox</span>
            <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 mt-1">Focus Coach</h1>
            <p className="text-sm text-slate-500 mt-1">Isolate your workspace, turn off alerts, and enter absolute flow state.</p>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
        
        {/* Toggle Zen Mode button */}
        <button
          onClick={() => setIsZenMode(!isZenMode)}
          className="mb-8 flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase tracking-wider text-[10px] px-5 py-3 rounded-2xl transition-colors shadow-xs cursor-pointer"
        >
          {isZenMode ? (
            <>
              <Minimize2 className="w-4 h-4 text-white" />
              <span>Exit Zen Space</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 text-white" />
              <span>Enter Zen Isolation Mode</span>
            </>
          )}
        </button>

        {/* Big Pomodoro Ring */}
        <div className="relative w-80 h-80 rounded-full flex items-center justify-center mb-8 border border-slate-200 bg-white shadow-lg">
          {/* Outer glowing pulsing aura */}
          <div className="absolute inset-0 rounded-full border border-indigo-200 animate-ping opacity-25 pointer-events-none" />
          
          <div className="text-center">
            <span className="text-[10px] font-bold font-mono tracking-wider text-indigo-600">
              {focusStage === 'work' ? 'FOCUS INTERVAL' : 'REST INTERVAL'}
            </span>
            <div className="text-6xl font-bold tracking-tight text-slate-900 font-mono mt-2 mb-4">
              {formatTime(timeRemaining)}
            </div>

            {/* Play controls */}
            <div className="flex justify-center gap-4">
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md transition-colors transform active:scale-95 cursor-pointer"
              >
                {isTimerRunning ? <Pause className="w-5 h-5 fill-white stroke-none" /> : <Play className="w-5 h-5 fill-white stroke-none pl-0.5" />}
              </button>

              <button
                onClick={() => {
                  setIsTimerRunning(false);
                  setTimeRemaining(focusStage === 'work' ? profile.focusDuration * 60 : 5 * 60);
                }}
                className="w-12 h-12 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Task target selector */}
        {!isZenMode && (
          <div className="w-full max-w-xl bg-white border border-slate-200/80 p-6 rounded-3xl mb-8 shadow-xs">
            <label className="text-[10px] font-bold font-mono uppercase tracking-wider text-slate-500 block mb-3">Concentration Anchor</label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-semibold text-slate-800 focus:outline-none focus:border-indigo-600 transition-colors cursor-pointer"
            >
              {activeTasks.length === 0 ? (
                <option value="">No active commitments. Relax!</option>
              ) : (
                activeTasks.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.priority} priority)</option>
                ))
              )}
            </select>
          </div>
        )}

        {/* Zen Speech Soundboard Panel */}
        <div className="w-full max-w-xl bg-white border border-slate-200/80 p-6 rounded-3xl mb-8 relative shadow-xs">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 font-mono">
              <Bot className="w-4 h-4 text-indigo-600" />
              TaskPilot Voice Coach
            </h3>
            
            <button
              onClick={handleFetchAiMotivation}
              disabled={isSynthesizing}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-white" />
              <span>{isSynthesizing ? "Synthesizing..." : "Trigger Motivation"}</span>
            </button>
          </div>

          <p className="text-xs text-indigo-950 font-medium italic leading-relaxed border-l-2 border-indigo-600 pl-3.5 py-1 bg-indigo-50/50 rounded-r-xl">
            "{aiSpeechQuote}"
          </p>
        </div>

        {/* Soundscapes selectors */}
        <div className="w-full max-w-xl bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xs">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-1.5 font-mono">
            <Volume2 className="w-4 h-4 text-indigo-600" />
            Active Flow Soundscapes
          </h3>

          <div className="grid grid-cols-2 gap-3.5 text-xs font-semibold">
            <button
              onClick={() => handleSoundscapeToggle('brown')}
              className={`p-4 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                activeSoundscape === 'brown' 
                  ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-bold shadow-xs' 
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
              }`}
            >
              <CloudRain className="w-5 h-5 text-indigo-600" />
              <span>Brown Deep Noise</span>
            </button>

            <button
              onClick={() => handleSoundscapeToggle('zen')}
              className={`p-4 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                activeSoundscape === 'zen' 
                  ? 'bg-sky-50 border-sky-500 text-sky-900 font-bold shadow-xs' 
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
              }`}
            >
              <TreePine className="w-5 h-5 text-sky-600" />
              <span>Forest Lofi Synthesizer</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
