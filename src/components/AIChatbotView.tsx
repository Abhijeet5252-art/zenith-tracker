import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  Search, 
  ExternalLink, 
  Trash2, 
  Download, 
  Flame, 
  Brain, 
  Zap, 
  Compass, 
  ShieldCheck, 
  Copy, 
  Check, 
  RefreshCw,
  Sliders,
  Globe
} from 'lucide-react';
import Markdown from 'react-markdown';
import { ChatMessage, UserProfile, RoutineTask, HabitItem, AppState } from '../types';
import { playHapticClick } from '../services/soundService';

interface AIChatbotViewProps {
  currentUser: UserProfile | null;
  tasks: RoutineTask[];
  habits: HabitItem[];
  highContrast?: boolean;
  state?: Partial<AppState>;
}

type ModelTier = 'complex' | 'general' | 'fast';
type PersonaType = 'zenith_master' | 'tactical_drill' | 'science_researcher' | 'habit_architect';

export const AIChatbotView: React.FC<AIChatbotViewProps> = ({
  currentUser,
  tasks,
  habits,
  highContrast,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('zenith_chat_history_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Fall back
      }
    }
    return [
      {
        id: 'msg-welcome',
        role: 'model',
        text: `### 🏛️ Welcome to the Zenith AI Accountability & Performance Intelligence Command

I am your dedicated **Zenith AI Mentor**, trained on high-performance neuroscience, habit systems, and strategic discipline.

**How can I assist your execution today?**
- ⚡ **Schedule Audit**: Optimize your active blocks to minimize cognitive friction.
- 🧬 **Neuroscience Insights**: Explore circadian focus windows and dopamine management.
- 🌐 **Live Web Grounding**: Search real-time peer-reviewed research and productivity protocols.
- 🧱 **Habit Stacking**: Design automated triggers for your daily non-negotiables.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'gemini-3.5-flash',
        persona: 'zenith_master',
      },
    ];
  });

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [modelTier, setModelTier] = useState<ModelTier>('general');
  const [persona, setPersona] = useState<PersonaType>('zenith_master');
  const [enableSearch, setEnableSearch] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    try {
      localStorage.setItem('zenith_chat_history_v2', JSON.stringify(messages));
    } catch {
      // Ignore
    }
  }, [messages]);

  const completedTasks = tasks.filter(t => t.status === 'completed');
  const activeTask = tasks.find(t => t.status === 'in_progress');
  const incompleteHabits = habits.slice(0, 3).map(h => h.name);

  const userContext = {
    userName: currentUser?.name || 'Warrior',
    currentStreak: currentUser?.currentStreak || 1,
    longestStreak: currentUser?.longestStreak || 1,
    level: currentUser?.level || 1,
    rank: currentUser?.rank || 'Novice',
    xp: currentUser?.xp || 0,
    focusMinutesToday: currentUser?.totalFocusMinutes || 0,
    completedTasksCount: completedTasks.length,
    totalTasksCount: tasks.length,
    activeTaskTitle: activeTask?.title || 'None',
    incompleteHabits,
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputPrompt).trim();
    if (!query || isLoading) return;

    playHapticClick();
    setInputPrompt('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      persona,
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory.slice(-12),
          persona,
          modelTier,
          enableSearch,
          userContext,
        }),
      });

      if (!res.ok) {
        throw new Error(`AI Gateway responded with HTTP ${res.status}`);
      }

      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: data.reply || 'Protocol acknowledged. Continue focused execution.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: data.modelUsed || (enableSearch ? 'gemini-3.7-flash' : modelTier === 'complex' ? 'gemini-3.1-pro-preview' : modelTier === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-3.7-flash'),
        persona,
        grounded: !!data.grounded,
        searchQueries: data.searchQueries || [],
        sources: data.sources || [],
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        text: `### ⚠️ Connection Notice\nCould not reach the AI service: ${err.message || 'Unknown network error'}.\n\n*Your local schedule and streak telemetry remain secure.*`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'offline-fallback',
        persona,
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    playHapticClick();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    playHapticClick();
    if (window.confirm('Reset this conversation thread?')) {
      const welcome: ChatMessage = {
        id: 'msg-welcome-reset',
        role: 'model',
        text: '### 🔄 Thread Reset\nReady for your next strategic query. Select your preferred persona and model tier above.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'gemini-3.5-flash',
        persona,
      };
      setMessages([welcome]);
      localStorage.removeItem('zenith_chat_history_v2');
    }
  };

  const handleExportTranscript = () => {
    playHapticClick();
    const transcript = messages.map(m => `[${m.timestamp}] ${m.role === 'user' ? 'USER' : 'ZENITH AI'}:\n${m.text}\n`).join('\n---\n\n');
    const blob = new Blob([transcript], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Zenith-AI-Transcript-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quickPrompts = [
    { label: 'Audit Today’s Schedule', text: 'Audit my today’s time-blocking schedule, diagnose potential bottlenecks, and recommend optimal deep work windows.' },
    { label: 'Procrastination Breakthrough', text: 'I am experiencing friction on my current priority task. Give me a 3-step psychological protocol to start immediately.' },
    { label: 'Search 2026 Focus Science', text: 'Search latest research on optimal focus duration, ultradian cycles, and NSDR protocols.' },
    { label: 'Atomic Habit Stacking', text: 'Design a 4-week progressive habit stacking formula to lock in my incomplete habits without willpower fatigue.' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className={`p-6 rounded-3xl border transition-all duration-300 ${
        highContrast 
          ? 'bg-white dark:bg-black border-slate-400 dark:border-slate-700' 
          : 'bg-gradient-to-r from-slate-900 via-[#0b1329] to-slate-900 text-white border-slate-800 shadow-xl'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                Zenith AI Intelligence Coach
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  Gemini Multi-Tier
                </span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Multi-turn conversational performance intelligence powered by Gemini with role-specific system guidance and real-time Google Search Grounding.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-3 bg-slate-800/80 p-3 rounded-2xl border border-slate-700/80 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-bold">
              <Flame className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{userContext.currentStreak}d Streak</span>
            </div>
            <div className="h-4 w-px bg-slate-700" />
            <div className="text-xs text-cyan-300 font-bold">
              {userContext.completedTasksCount}/{userContext.totalTasksCount} Tasks Done
            </div>
            <div className="h-4 w-px bg-slate-700" />
            <div className="text-xs text-indigo-300 font-bold">
              Rank: {userContext.rank}
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar: Persona, Model Tier, Google Search Grounding Toggle */}
      <div className={`p-4 rounded-2xl border transition-all ${
        highContrast
          ? 'bg-white dark:bg-black border-slate-400 dark:border-slate-700'
          : 'bg-white/80 dark:bg-[#0b1329]/80 backdrop-blur-xl border-slate-200/80 dark:border-slate-800 shadow-md'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* 1. Persona Selector */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-cyan-500" />
              Coach Persona & Role
            </label>
            <select
              value={persona}
              onChange={(e) => {
                playHapticClick();
                setPersona(e.target.value as PersonaType);
              }}
              className="w-full text-xs font-semibold px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
            >
              <option value="zenith_master">🏛️ Zenith Master (Executive & Strategy)</option>
              <option value="tactical_drill">⚡ Tactical Drill (Urgency & No-Excuses)</option>
              <option value="science_researcher">🧬 Neuroscience & Biology (Huberman/Evidence)</option>
              <option value="habit_architect">🧱 Habit Architect (Atomic Stacking)</option>
            </select>
          </div>

          {/* 2. Model Tier Selector */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-indigo-500" />
              Intelligence Engine
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => { playHapticClick(); setModelTier('complex'); }}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                  modelTier === 'complex'
                    ? 'bg-purple-600 text-white border-purple-500 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900'
                }`}
                title="Complex tasks: gemini-3.1-pro-preview"
              >
                🧠 Complex
              </button>
              <button
                type="button"
                onClick={() => { playHapticClick(); setModelTier('general'); }}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                  modelTier === 'general'
                    ? 'bg-cyan-600 text-white border-cyan-500 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900'
                }`}
                title="General tasks: gemini-3.5-flash"
              >
                ⚡ General
              </button>
              <button
                type="button"
                onClick={() => { playHapticClick(); setModelTier('fast'); }}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                  modelTier === 'fast'
                    ? 'bg-amber-600 text-white border-amber-500 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900'
                }`}
                title="Fast tasks: gemini-3.1-flash-lite"
              >
                🚀 Fast
              </button>
            </div>
          </div>

          {/* 3. Search Grounding & Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2 md:pt-4">
            <button
              type="button"
              onClick={() => {
                playHapticClick();
                setEnableSearch(!enableSearch);
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                enableSearch
                  ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/25 ring-2 ring-blue-400/30'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
              title="Google Search Grounding (gemini-3.5-flash with live web tools)"
            >
              <Globe className={`w-3.5 h-3.5 ${enableSearch ? 'animate-spin text-white' : 'text-blue-500'}`} />
              <span>Google Search: {enableSearch ? 'ON' : 'OFF'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportTranscript}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
                title="Export Transcript"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 border border-slate-200 dark:border-slate-700 transition-colors"
                title="Clear Conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Thread Container */}
      <div className={`rounded-3xl border flex flex-col h-[560px] transition-all ${
        highContrast
          ? 'bg-white dark:bg-black border-slate-400 dark:border-slate-700'
          : 'bg-white/80 dark:bg-[#0b1329]/80 backdrop-blur-xl border-slate-200/80 dark:border-slate-800 shadow-xl'
      }`}>
        {/* Scrollable Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scrollbar">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {/* AI Avatar */}
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-cyan-500/20">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                {/* Message Bubble */}
                <div className={`max-w-[88%] sm:max-w-[78%] space-y-2`}>
                  {/* Metadata Header */}
                  <div className={`flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {isUser ? (currentUser?.name || 'You') : 'Zenith AI'}
                    </span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                    {msg.modelUsed && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                        {msg.modelUsed}
                      </span>
                    )}
                    {msg.grounded && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center gap-1">
                        <Search className="w-2.5 h-2.5" /> Grounded
                      </span>
                    )}
                  </div>

                  {/* Bubble Content */}
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed relative group transition-all ${
                    isUser
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white rounded-tr-xs shadow-md shadow-cyan-500/15'
                      : 'bg-slate-100 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-tl-xs shadow-xs'
                  }`}>
                    {/* Markdown Renderer in compliance with framework guide */}
                    <div className="prose prose-sm dark:prose-invert max-w-none text-inherit prose-headings:font-bold prose-headings:tracking-tight prose-headings:my-2 prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5">
                      <Markdown>{msg.text}</Markdown>
                    </div>

                    {/* Grounded Web Sources (if available) */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          Verified Web Sources ({msg.sources.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((src, sIdx) => (
                            <a
                              key={sIdx}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[11px] font-medium hover:underline max-w-xs truncate"
                              title={src.title}
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Copy Button on Bubble */}
                    <button
                      type="button"
                      onClick={() => handleCopyText(msg.id, msg.text)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/10 dark:bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity text-slate-700 dark:text-slate-300 hover:text-cyan-500"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* User Avatar */}
                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0 font-bold text-xs">
                    {currentUser?.avatar ? (
                      <img src={currentUser.avatar} alt="User" className="w-full h-full rounded-xl object-cover" />
                    ) : (
                      (currentUser?.name?.[0] || 'U')
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}

          {/* Loading Indicator */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-3.5 justify-start"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shrink-0 animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-sm flex items-center gap-2.5 text-slate-500 dark:text-slate-400">
                <RefreshCw className="w-4 h-4 animate-spin text-cyan-500" />
                <span>
                  {enableSearch 
                    ? 'Grounding query with Google Search & Gemini 3.5 Flash...'
                    : modelTier === 'complex' 
                    ? 'Synthesizing strategic directives with Gemini 3.1 Pro...'
                    : 'Generating tactical guidance...'}
                </span>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40">
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 shrink-0 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" /> Quick Prompts:
            </span>
            {quickPrompts.map((p, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => handleSendMessage(p.text)}
                disabled={isLoading}
                className="shrink-0 text-xs px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 border border-slate-200 dark:border-slate-700 hover:border-cyan-400/50 transition-all font-medium disabled:opacity-50"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0b1329] rounded-b-3xl flex items-center gap-2.5"
        >
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={`Ask your ${persona.replace('_', ' ')} (${enableSearch ? 'Google Search ON' : modelTier.toUpperCase()})...`}
            disabled={isLoading}
            className="flex-1 text-sm px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-cyan-500 transition-all"
          />

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className="p-3 sm:px-5 sm:py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-bold text-sm flex items-center gap-2 shadow-md shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95 transition-all shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </motion.button>
        </form>
      </div>
    </div>
  );
};
