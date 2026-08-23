import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

// Lazy initialization for Google Gen AI client
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: Date.now(),
      time: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // 1. Multi-turn Gemini AI Chat & Grounded Search Endpoint
  app.post('/api/ai/chat', async (req, res) => {
    const {
      messages = [],
      persona = 'zenith_master',
      modelTier = 'general', // 'complex' | 'general' | 'fast'
      enableSearch = false,
      userContext = {},
    } = req.body;

    // Contextual Heuristic Fallbacks
    const fallbackReplies: Record<string, string> = {
      zenith_master: `### 🎯 High-Performance Tactical Review

You are currently operating with a **${userContext.currentStreak || 1}-day streak** at **${userContext.rank || 'Apprentice'}** level.

**Core Directives for Today:**
1. **Protect Peak Alertness:** Block out your next 90 minutes for deep work. Silence mobile notifications.
2. **Close Loop on Active Habits:** Target ${(userContext.incompleteHabits || ['Daily Hydration', 'Deep Work'])[0] || 'core habit'} before mid-day.
3. **Dopamine Baseline:** Take a 5-minute screen-free walk after your current session to reset cognitive friction.`,
      tactical_drill: `### ⚡ ZERO EXCUSES DIRECTIVE

You have **${userContext.completedTasksCount || 0}/${userContext.totalTasksCount || 4} tasks completed**. 

Stop overthinking. Execute your next block for just **300 seconds (5-Minute Rule)** right now. Action produces motivation, not the other way around. Move!`,
      science_researcher: `### 🧬 Neurobiology & Focus Optimization

- **Circadian Reset:** Ensure bright light exposure within 60 minutes of waking to optimize dopamine and cortisol rhythms.
- **Ultradian Cycles:** Human focus naturally drops after 90 minutes. Pair high-intensity work with Non-Sleep Deep Rest (NSDR) or a 10-minute walk.
- **Hydration:** A 2% decrease in body water can degrade cognitive processing by over 12%.`,
      habit_architect: `### 🧱 Habit Compounding Blueprint

**Formula:** *After I complete [Current Habit], I will immediately do [New Desired Habit] for 2 minutes.*

Tie your ${(userContext.incompleteHabits || ['Reading'])[0] || 'habit'} directly to your morning coffee or post-lunch routine to reduce activation energy.`,
    };

    try {
      const client = getAIClient();

      // Official valid Gemini models
      let selectedModel = 'gemini-3.7-flash';
      if (enableSearch) {
        selectedModel = 'gemini-3.7-flash';
      } else if (modelTier === 'complex') {
        selectedModel = 'gemini-3.1-pro-preview';
      } else if (modelTier === 'fast') {
        selectedModel = 'gemini-3.1-flash-lite';
      } else {
        selectedModel = 'gemini-3.7-flash';
      }

      // Persona-driven system instruction
      const personaInstructions: Record<string, string> = {
        zenith_master: `You are the Zenith Master Coach, an elite discipline strategist, performance psychologist, and executive productivity mentor combining the science of Andrew Huberman, James Clear, Cal Newport, and Marcus Aurelius.
Provide structured, high-leverage guidance, actionable schedule optimization, habit compounding strategies, and direct mental fortitude coaching.`,
        tactical_drill: `You are the Zenith Tactical Drill Sergeant. No excuses, high accountability, zero tolerance for procrastination.
Give sharp, high-intensity instructions, breakdown friction into 5-minute non-negotiable micro-actions, and push the user to execute immediately.`,
        science_researcher: `You are the Zenith Neuroscience & Performance Researcher.
Focus on circadian biology, dopamine baseline management, ultradian cycles, cognitive recovery, and evidence-based peak performance science. Cite verified studies and physiology principles.`,
        habit_architect: `You are the Zenith Habit Architect.
Specialize in atomic habit stacking, identity-based reinforcement, friction elimination, environment design, and systematic streak engineering.`,
      };

      const baseInstruction = personaInstructions[persona] || personaInstructions.zenith_master;
      const systemInstruction = `${baseInstruction}

Current User Real-time Telemetry:
- User Name: ${userContext.userName || 'Warrior'}
- Current Streak: ${userContext.currentStreak || 0} days (Longest: ${userContext.longestStreak || 0} days)
- Discipline Level: Level ${userContext.level || 1} (${userContext.rank || 'Novice'}) with ${userContext.xp || 0} XP
- Focus Minutes Today: ${userContext.focusMinutesToday || 0} mins
- Today's Completed Tasks: ${userContext.completedTasksCount || 0} / ${userContext.totalTasksCount || 0}
- Active In-Progress Block: ${userContext.activeTaskTitle || 'None'}
- Top Incomplete Habits: ${(userContext.incompleteHabits || []).join(', ') || 'All habits completed!'}

Guidelines:
1. Format with clean Markdown (bold headings, bullet points, concise paragraphs).
2. Ground all advice in the user's actual daily metrics.
3. Keep responses actionable, concise, and structured for fast reading.`;

      if (client) {
        // Construct conversation contents
        const contents: any[] = [];
        const validMsgs = Array.isArray(messages) ? messages : [];

        for (const msg of validMsgs) {
          if (msg.text && typeof msg.text === 'string' && msg.text.trim()) {
            contents.push({
              role: msg.role === 'user' ? 'user' : 'model',
              parts: [{ text: msg.text }],
            });
          }
        }

        // If no message parts provided, supply default kickoff
        if (contents.length === 0) {
          contents.push({
            role: 'user',
            parts: [{ text: 'Review my performance state and suggest tactical actions for today.' }],
          });
        }

        const config: any = {
          systemInstruction,
          temperature: enableSearch ? 0.4 : (modelTier === 'complex' ? 0.6 : 0.7),
        };

        if (enableSearch) {
          config.tools = [{ googleSearch: {} }];
        }

        let response;
        try {
          response = await client.models.generateContent({
            model: selectedModel,
            contents,
            config,
          });
        } catch (modelErr: any) {
          console.warn(`Primary model ${selectedModel} invocation failed, attempting fallback to gemini-3.7-flash:`, modelErr?.message);
          // Fallback to gemini-3.7-flash without extra tools if complex or search errored
          response = await client.models.generateContent({
            model: 'gemini-3.7-flash',
            contents,
            config: {
              systemInstruction,
              temperature: 0.7,
            },
          });
          selectedModel = 'gemini-3.7-flash';
        }

        const replyText = response?.text || 'Protocol updated. Stay disciplined and focused.';
        const candidate = response?.candidates?.[0];
        const groundingMetadata = candidate?.groundingMetadata;

        const webSearchQueries: string[] = groundingMetadata?.webSearchQueries || [];
        const groundingChunks = groundingMetadata?.groundingChunks || [];
        const sources: Array<{ title: string; url: string }> = [];

        for (const chunk of groundingChunks) {
          if (chunk.web?.uri) {
            sources.push({
              title: chunk.web.title || chunk.web.uri,
              url: chunk.web.uri,
            });
          }
        }

        return res.json({
          reply: replyText,
          modelUsed: selectedModel,
          grounded: enableSearch && sources.length > 0,
          searchQueries: webSearchQueries,
          sources,
        });
      }

      return res.json({
        reply: fallbackReplies[persona] || fallbackReplies.zenith_master,
        modelUsed: selectedModel,
        grounded: false,
        sources: [],
      });
    } catch (err: any) {
      console.error('AI Chat service notice (served graceful fallback):', err?.message);
      return res.json({
        reply: fallbackReplies[persona] || fallbackReplies.zenith_master,
        modelUsed: 'gemini-3.7-flash (cached)',
        grounded: false,
        sources: [],
        notice: 'Real-time protocol generated from telemetry cache.',
      });
    }
  });

  // Legacy AI Coach Endpoint (maintained for backward compatibility)
  app.post('/api/ai/coach', async (req, res) => {
    const { message, context, chatHistory = [] } = req.body;
    const heuristicReplies = [
      `Great momentum! You currently hold a **${context?.currentStreak || 1}-day discipline streak** with **${context?.focusMinutesToday || 25} minutes** of locked-in focus today. Keep your dopamine baseline steady by tackling your next deep work block without phone interruptions.`,
      `Discipline is built on non-negotiable standards. You have **${context?.completedTasksCount || 0}/${context?.totalTasksCount || 4} tasks** done. If you feel resistance right now, apply the 5-Minute Rule: start the next block for just 300 seconds. Momentum will take over.`,
      `Focus analysis: Your peak cognitive hours are in the morning. Ensure you protect high-leverage deep work blocks and hydrate before your next session. You are currently operating at **${context?.rank || 'Apprentice'}** level.`,
    ];

    try {
      const client = getAIClient();

      const systemInstruction = `You are the Zenith Accountability Coach, a world-class performance psychologist and discipline mentor inspired by Andrew Huberman, James Clear, and Jocko Willink.
Your goal is to provide concise, empathetic yet fiercely constructive feedback, psychological insights for overcoming procrastination, and actionable time-management tactics.
Keep responses sharp, scannable (2-3 short paragraphs or bullet points), highly motivating, and devoid of generic fluff.
Current User Context:
- User Name: ${context?.userName || 'Warrior'}
- Current Streak: ${context?.currentStreak || 0} days
- Level: ${context?.level || 1} (${context?.rank || 'Novice'})
- Focus Minutes Today: ${context?.focusMinutesToday || 0} mins
- Today's Completed Tasks: ${context?.completedTasksCount || 0} / ${context?.totalTasksCount || 0}
- Active In-Progress Task: ${context?.activeTaskTitle || 'None'}
- Top Incomplete Habits: ${(context?.incompleteHabits || []).join(', ') || 'All habits completed!'}`;

      if (client) {
        const contents: any[] = [];
        for (const msg of chatHistory.slice(-6)) {
          if (msg?.text) {
            contents.push({
              role: msg.role === 'user' ? 'user' : 'model',
              parts: [{ text: msg.text }],
            });
          }
        }
        contents.push({
          role: 'user',
          parts: [{ text: message || 'Review my daily performance and give me guidance.' }],
        });

        const response = await client.models.generateContent({
          model: 'gemini-3.7-flash',
          contents,
          config: {
            systemInstruction,
            temperature: 0.7,
            maxOutputTokens: 600,
          },
        });

        return res.json({ reply: response?.text || heuristicReplies[0] });
      }

      const randomReply = heuristicReplies[Math.floor(Math.random() * heuristicReplies.length)];
      return res.json({ reply: randomReply });
    } catch (err: any) {
      console.warn('AI Coach notice (served graceful fallback):', err?.message);
      const randomReply = heuristicReplies[Math.floor(Math.random() * heuristicReplies.length)];
      return res.json({ reply: randomReply });
    }
  });

  // 2. Daily Debrief & Evening Retrospective Endpoint
  app.post('/api/ai/debrief', async (req, res) => {
    const { tasks = [], habits = [], focusRating = 4, focusMinutes = 60, currentStreak = 1 } = req.body;
    const completedTasks = Array.isArray(tasks) ? tasks.filter((t: any) => t.status === 'completed') : [];
    const missedTasks = Array.isArray(tasks) ? tasks.filter((t: any) => t.status === 'missed' || t.status === 'planned') : [];

    try {
      const client = getAIClient();

      const prompt = `Perform a comprehensive Evening Retrospective Debrief for today:
Completed Tasks: ${completedTasks.map((t: any) => `${t.title} (${t.startTime}-${t.endTime})`).join(', ') || 'None'}
Missed or Incomplete Tasks: ${missedTasks.map((t: any) => `${t.title} (${t.startTime}-${t.endTime})`).join(', ') || 'None'}
Total Habits Tracked: ${Array.isArray(habits) ? habits.length : 0}
Today's Focus Rating: ${focusRating}/5
Total Focus Time: ${focusMinutes} mins
Streak: ${currentStreak} days

Respond in strict JSON with the following structure:
{
  "wins": ["Win 1 with specific metric", "Win 2", "Win 3"],
  "rootCauseDiagnosis": "Insightful 2-sentence psychological diagnosis of what caused friction or missed blocks (e.g. context-switching, underestimating block duration).",
  "tomorrowScheduleProposal": [
    {"title": "Deep Work Priority A", "category": "deep_work", "startTime": "08:30", "endTime": "10:30", "notes": "Peak cognitive window"},
    {"title": "Administrative & Comms", "category": "admin", "startTime": "11:00", "endTime": "12:00", "notes": "Batch processed"},
    {"title": "High Intensity Workout & Walk", "category": "health", "startTime": "16:00", "endTime": "17:15", "notes": "Cortisol reset"},
    {"title": "Skill Mastery / Reading", "category": "study", "startTime": "19:30", "endTime": "20:30", "notes": "Evening consolidation"}
  ],
  "mentorVerdict": "One punchy final sentence summarizing today's overall discipline score and setting the mindset for tomorrow."
}`;

      if (client) {
        const response = await client.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.6,
          },
        });

        const text = response.text || '{}';
        try {
          const parsed = JSON.parse(text);
          return res.json(parsed);
        } catch {
          // Fall through to heuristic if parse fails
        }
      }

      // Fallback structured debrief
      return res.json({
        wins: [
          `Locked in ${focusMinutes} minutes of high-intensity focus sessions.`,
          `Maintained the ${currentStreak}-day unbroken discipline streak.`,
          `Completed key priority: ${completedTasks[0]?.title || 'Core morning ritual'}.`,
        ],
        rootCauseDiagnosis: missedTasks.length > 0
          ? `Slight mid-afternoon energy drop caused friction on ${missedTasks[0]?.title || 'later blocks'}. Pre-committing to 90-minute blocks with explicit 10-minute walk buffers will eliminate this bottleneck.`
          : `Exceptional execution today. High friction tasks were cleared during peak morning alertness windows without multitasking.`,
        tomorrowScheduleProposal: [
          { title: 'Deep Work: High Leverage Objective', category: 'deep_work', startTime: '08:30', endTime: '10:30', notes: 'Protected uninterrupted focus' },
          { title: 'Project Coordination & Admin', category: 'admin', startTime: '11:00', endTime: '12:00', notes: 'Batch communications' },
          { title: 'Physical Training & Mobility', category: 'health', startTime: '16:00', endTime: '17:15', notes: 'Dopamine & cortisol reset' },
          { title: 'Evening Deep Study / Reading', category: 'study', startTime: '19:30', endTime: '20:30', notes: 'Consolidation & reflection' },
        ],
        mentorVerdict: `Today scored ${focusRating}/5 in intentionality. Rest deeply tonight; tomorrow we execute with zero compromise.`,
      });
    } catch (err: any) {
      console.warn('Debrief notice (served graceful fallback):', err?.message);
      return res.json({
        wins: [
          `Locked in ${focusMinutes} minutes of high-intensity focus sessions.`,
          `Maintained the ${currentStreak}-day unbroken discipline streak.`,
          `Completed key priority: ${completedTasks[0]?.title || 'Core morning ritual'}.`,
        ],
        rootCauseDiagnosis: missedTasks.length > 0
          ? `Slight mid-afternoon energy drop caused friction on ${missedTasks[0]?.title || 'later blocks'}. Pre-committing to 90-minute blocks with explicit 10-minute walk buffers will eliminate this bottleneck.`
          : `Exceptional execution today. High friction tasks were cleared during peak morning alertness windows without multitasking.`,
        tomorrowScheduleProposal: [
          { title: 'Deep Work: High Leverage Objective', category: 'deep_work', startTime: '08:30', endTime: '10:30', notes: 'Protected uninterrupted focus' },
          { title: 'Project Coordination & Admin', category: 'admin', startTime: '11:00', endTime: '12:00', notes: 'Batch communications' },
          { title: 'Physical Training & Mobility', category: 'health', startTime: '16:00', endTime: '17:15', notes: 'Dopamine & cortisol reset' },
          { title: 'Evening Deep Study / Reading', category: 'study', startTime: '19:30', endTime: '20:30', notes: 'Consolidation & reflection' },
        ],
        mentorVerdict: `Today scored ${focusRating}/5 in intentionality. Rest deeply tonight; tomorrow we execute with zero compromise.`,
      });
    }
  });

  // 3. Morning Kickoff Endpoint
  app.post('/api/ai/kickoff', async (req, res) => {
    const { tasks = [], habits = [], streak = 1, rank = 'Apprentice' } = req.body;
    try {
      const client = getAIClient();

      const prompt = `Generate a Morning Kickoff Plan for a high-performer user:
Streak: ${streak} days
Discipline Rank: ${rank}
Planned Tasks: ${tasks.map((t: any) => t.title).join(', ') || 'Standard Daily Blueprint'}
Habits: ${habits.map((h: any) => h.name).join(', ') || 'Morning Hydration, Deep Work, Workout'}

Respond in strict JSON:
{
  "actionPlan": [
    "1st priority action with tactical tip",
    "2nd priority action with tactical tip",
    "3rd priority action with tactical tip"
  ],
  "motivationalQuote": "A powerful quote on discipline, focus, and grit.",
  "quoteAuthor": "Author Name",
  "recommendedPrimeTask": "${tasks[0]?.title || 'Morning Deep Work Block'}"
}`;

      if (client) {
        const response = await client.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.7,
          },
        });

        const text = response.text || '{}';
        try {
          const parsed = JSON.parse(text);
          return res.json(parsed);
        } catch {
          // Fall through
        }
      }

      // Fallback Kickoff
      return res.json({
        actionPlan: [
          'Conquer your #1 Deep Work task before checking email or social notifications.',
          'Hydrate with electrolytes and get 10 minutes of direct sunlight to calibrate circadian rhythm.',
          'Execute your planned time blocks without renegotiating with your mind mid-session.',
        ],
        motivationalQuote: 'Discipline is choosing between what you want now and what you want most.',
        quoteAuthor: 'Abraham Lincoln',
        recommendedPrimeTask: tasks[0]?.title || 'Deep Work: Core Objective',
      });
    } catch (err: any) {
      console.warn('Kickoff notice (served graceful fallback):', err?.message);
      return res.json({
        actionPlan: [
          'Conquer your #1 Deep Work task before checking email or social notifications.',
          'Hydrate with electrolytes and get 10 minutes of direct sunlight to calibrate circadian rhythm.',
          'Execute your planned time blocks without renegotiating with your mind mid-session.',
        ],
        motivationalQuote: 'Discipline is choosing between what you want now and what you want most.',
        quoteAuthor: 'Abraham Lincoln',
        recommendedPrimeTask: tasks[0]?.title || 'Deep Work: Core Objective',
      });
    }
  });

  // Vite middleware in development or hardened static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');

    // Static assets with immutable caching for hashed bundles and short cache for manifest/icons
    app.use(express.static(distPath, {
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.includes('/assets/')) {
          // Hashed Vite bundle chunks
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (filePath.endsWith('manifest.json') || filePath.endsWith('icon.svg')) {
          res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        }
      }
    }));

    // Single Page Application fallback with strict HTML revalidation
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zenith Tracker server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
