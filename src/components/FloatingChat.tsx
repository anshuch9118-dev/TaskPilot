import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  X, 
  Sparkles, 
  MessageSquare, 
  Volume2, 
  VolumeX, 
  Terminal, 
  Clock,
  ArrowRight,
  User
} from 'lucide-react';
import { Task, UserProfile } from '../types';
import { askChatCoachWithAI, speakTextWithAI } from '../lib/api';

interface FloatingChatProps {
  tasks: Task[];
  profile: UserProfile;
}

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export default function FloatingChat({ tasks, profile }: FloatingChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'chat_init',
      role: 'model',
      text: "👋 Hey there! I am your Last-Minute Life Saver conversational coach. Ask me to break down goals, plan alternatives, or give you a blast of productivity motivation!",
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isTyping) return;

    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      text: inputValue.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    try {
      // Package clean conversation logs
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      
      const responseText = await askChatCoachWithAI(userMsg.text, history, tasks, profile);
      
      const aiMsg: Message = {
        id: `msg_ai_${Date.now()}`,
        role: 'model',
        text: responseText,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        id: `msg_err_${Date.now()}`,
        role: 'model',
        text: "My apologies! I failed to retrieve a response. Ensure your GEMINI_API_KEY is configured in the UI Secrets panel.",
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Speaks response vocally
  const handleVoiceListen = async (msgId: string, text: string) => {
    if (isSpeaking === msgId) {
      window.speechSynthesis.cancel();
      setIsSpeaking(null);
      return;
    }

    setIsSpeaking(msgId);
    try {
      // Try TTS endpoint
      const audioPcm = await speakTextWithAI(text);
      if (audioPcm) {
        const audio = new Audio(`data:audio/mp3;base64,${audioPcm}`);
        audio.play();
        audio.onended = () => setIsSpeaking(null);
      } else {
        throw new Error();
      }
    } catch {
      // Fallback to native synthesis
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.05;
        utterance.onend = () => setIsSpeaking(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setIsSpeaking(null);
      }
    }
  };

  return (
    <>
      {/* Floating Action Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2 border border-slate-700 font-mono font-bold text-[10px] uppercase tracking-wider cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-white animate-pulse" />
          <span>Ask AI Coach</span>
        </button>
      )}

      {/* Floating Chat Slider Panel */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-[500px] z-50 bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800 animate-fade-in font-sans">
          
          {/* Drawer Header */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-100">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 font-display">TaskPilot Live Coach</h4>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-[8px] text-slate-500 font-bold uppercase font-mono tracking-wider">Online • Context Locked</span>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Message List viewport */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/40">
            {messages.map((msg) => (
              <div 
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {/* Profile Icon */}
                <div className={`p-1.5 rounded-xl text-xs shrink-0 h-8 w-8 flex items-center justify-center ${
                  msg.role === 'user' ? 'bg-slate-900 text-white font-bold' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                }`}>
                  {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className={`p-3 rounded-2xl relative border ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 border-indigo-600 text-white rounded-tr-none shadow-xs' 
                    : 'bg-white border-slate-200 text-slate-800 rounded-tl-none shadow-xs'
                }`}>
                  <p className="text-xs leading-relaxed whitespace-pre-line pr-4">{msg.text}</p>
                  
                  {/* Read Aloud button (for AI responses) */}
                  {msg.role === 'model' && (
                    <button
                      onClick={() => handleVoiceListen(msg.id, msg.text)}
                      className={`absolute bottom-2 right-2 text-slate-400 hover:text-indigo-600 transition cursor-pointer ${
                        isSpeaking === msg.id ? 'text-indigo-600' : ''
                      }`}
                      title="Read aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex gap-3 max-w-[85%]">
                <div className="p-1.5 bg-indigo-50 rounded-xl text-indigo-600 border border-indigo-100 shrink-0 h-8 w-8 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3 bg-white border border-slate-200 text-slate-400 rounded-2xl rounded-tl-none text-xs flex items-center gap-1 shadow-xs">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Form message input */}
          <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g. Can you break down task 1?"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={isTyping || !inputValue.trim()}
              className="p-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl transition disabled:opacity-40 flex items-center justify-center font-bold shrink-0 cursor-pointer shadow-xs"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </form>

        </div>
      )}
    </>
  );
}
