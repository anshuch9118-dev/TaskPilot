import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Lazy init Gemini client to avoid crashes on startup if GEMINI_API_KEY is not defined
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "" || apiKey.includes("PLACEHOLDER")) {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Ensure the dist folder exists in production so it doesn't fail
const distPath = path.join(process.cwd(), 'dist');

// API Routes

// 1. Parse Tasks
app.post("/api/gemini/parse-tasks", async (req, res) => {
  try {
    const { prompt, todayDate } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Intelligent fallback parser
      const words = prompt.toLowerCase();
      let category = "General";
      if (words.includes("exam") || words.includes("test") || words.includes("midterm")) category = "Exam";
      else if (words.includes("assignment") || words.includes("homework") || words.includes("report")) category = "Assignment";
      else if (words.includes("project") || words.includes("code") || words.includes("build") || words.includes("app")) category = "Project";
      else if (words.includes("health") || words.includes("gym") || words.includes("exercise") || words.includes("workout")) category = "Health";
      else if (words.includes("interview") || words.includes("meeting") || words.includes("career")) category = "Interview";

      const parsed = [
        {
          name: prompt.substring(0, 80).trim() || "Analyze project backlog",
          deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          priority: words.includes("urgent") || words.includes("asap") || words.includes("high") ? "high" : "medium",
          estimatedDuration: words.includes("long") || words.includes("big") ? 4 : 2,
          category,
          difficulty: words.includes("hard") || words.includes("difficult") ? "hard" : "medium",
          focusLevel: "medium",
          bestTimeToWork: "09:00 AM"
        }
      ];
      return res.json({ tasks: parsed });
    }

    const systemInstruction = `You are a productivity engine. The current date is ${todayDate || new Date().toISOString().split('T')[0]}.
Parse the user's natural language input and extract a list of actionable tasks.
For deadlines: If the user says "tomorrow", calculate the proper date based on ${todayDate || "today"}. If they specify a day of the week, choose the next occurrence of that day.
Ensure all extracted tasks fit the schema. Do not add any extra fields.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Name of the task" },
              deadline: { type: Type.STRING, description: "ISO date string (YYYY-MM-DD)" },
              priority: { type: Type.STRING, enum: ["high", "medium", "low"], description: "Urgency/impact" },
              estimatedDuration: { type: Type.NUMBER, description: "Estimated completion time in hours" },
              category: { type: Type.STRING, description: "e.g. Exam, Assignment, Interview, Project, Health, General" },
              difficulty: { type: Type.STRING, enum: ["easy", "medium", "hard"] },
              focusLevel: { type: Type.STRING, enum: ["high", "medium", "low"] },
              bestTimeToWork: { type: Type.STRING, description: "Ideal work slot, e.g. '09:00 AM' or 'Afternoon'" }
            },
            required: ["name", "deadline", "priority", "estimatedDuration", "category", "difficulty", "focusLevel"]
          }
        }
      }
    });

    const parsed = JSON.parse(response.text || "[]");
    res.json({ tasks: parsed });
  } catch (error: any) {
    console.error("Parse Tasks Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Generate Daily Schedule
app.post("/api/gemini/generate-schedule", async (req, res) => {
  try {
    const { tasks, todayDate, profile } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      // Custom schedule constructor fallback
      const activeTasks = Array.isArray(tasks) ? tasks.filter((t: any) => t.status !== 'completed') : [];
      const schedule = [
        { id: 'sch_1', time: '08:00 AM - 08:30 AM', type: 'meal', title: 'Healthy Breakfast', description: 'Fuel up for the high priority DBMS revision task', energyRequired: 'low', completed: false },
        { id: 'sch_2', time: '08:30 AM - 10:30 AM', type: 'focus_session', title: activeTasks[0] ? `Focus: ${activeTasks[0].name}` : 'Core Focus Sprint', description: 'Solve clashing work segments first', associatedTaskId: activeTasks[0]?.id || null, energyRequired: 'high', completed: false },
        { id: 'sch_3', time: '10:30 AM - 10:45 AM', type: 'break', title: 'Quick Coffee Break', description: 'Step away from screen, stretch', energyRequired: 'low', completed: false },
        { id: 'sch_4', time: '10:45 AM - 12:45 PM', type: 'focus_session', title: activeTasks[1] ? `Focus: ${activeTasks[1].name}` : 'Secondary Target Focus', description: 'Complete subtask milestones', associatedTaskId: activeTasks[1]?.id || null, energyRequired: 'medium', completed: false },
        { id: 'sch_5', time: '12:45 PM - 01:30 PM', type: 'meal', title: 'Power Lunch & Reset', description: 'Nourish your body and clear mind', energyRequired: 'low', completed: false },
        { id: 'sch_6', time: '01:30 PM - 03:30 PM', type: 'focus_session', title: activeTasks[2] ? `Focus: ${activeTasks[2].name}` : 'Review and Ship Tasks', description: 'Push past procrastination blockers', associatedTaskId: activeTasks[2]?.id || null, energyRequired: 'high', completed: false },
        { id: 'sch_7', time: '03:30 PM - 04:00 PM', type: 'exercise', title: 'Afternoon Refresh Walk', description: 'Increase heart rate, get blood flowing', energyRequired: 'low', completed: false },
        { id: 'sch_8', time: '04:00 PM - 06:00 PM', type: 'focus_session', title: 'Weekly Goals Check', description: 'Track speed & finalize assignments', energyRequired: 'medium', completed: false }
      ];
      return res.json({ schedule });
    }

    const systemInstruction = `You are an elite productivity scheduler.
Create a structured hourly schedule (ScheduleItem) for ${todayDate || "today"}.
Incorporate:
- Sleep slots (usually matching user's working hours bounds or defaults like 11:00 PM - 07:00 AM)
- Breaks (Pomodoro break slots of 5-15 mins following heavy work)
- Meals (Breakfast, Lunch, Dinner)
- Exercise/Leisure
- Focus sessions specifically mapped to tasks in the user's list (use the task's id in associatedTaskId field)

Align focus sessions with the task's bestTimeToWork, difficulty, and user's energy preference (${profile?.energyPreference || "flexible"}).
Ensure reasonable breaks and do not overcrowd.
Output JSON complying strictly to the Schema.`;

    const prompt = `Tasks: ${JSON.stringify(tasks)}
Profile: Working hours: ${profile?.workingHoursStart || "09:00"} to ${profile?.workingHoursEnd || "18:00"}. Energy preference: ${profile?.energyPreference || "flexible"}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              time: { type: Type.STRING, description: "Time slot, e.g., '09:00 AM - 10:00 AM'" },
              type: { type: Type.STRING, enum: ["focus_session", "break", "meal", "exercise", "sleep", "leisure"] },
              title: { type: Type.STRING, description: "Activity name" },
              description: { type: Type.STRING, description: "Brief guidance/instruction" },
              associatedTaskId: { type: Type.STRING, description: "Task ID if this is a focus session for a task" },
              energyRequired: { type: Type.STRING, enum: ["high", "medium", "low"] },
              completed: { type: Type.BOOLEAN, description: "Set to false" }
            },
            required: ["time", "type", "title", "energyRequired", "completed"]
          }
        }
      }
    });

    const schedule = JSON.parse(response.text || "[]");
    res.json({ schedule });
  } catch (error: any) {
    console.error("Generate Schedule Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Goal Breakdown into Subtasks
app.post("/api/gemini/breakdown-task", async (req, res) => {
  try {
    const { taskName, duration } = req.body;
    if (!taskName) {
      return res.status(400).json({ error: "Task name is required" });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Custom subtasks fallback
      const subtasks = [
        { name: "Define core components & outline action checklist", estimatedTime: 30, priority: "high", dependencies: [] },
        { name: "Execute primary architecture & setup environment parameters", estimatedTime: 60, priority: "high", dependencies: ["Define core components & outline action checklist"] },
        { name: "Validate, debug, and ship production build", estimatedTime: 45, priority: "medium", dependencies: ["Execute primary architecture & setup environment parameters"] }
      ];
      return res.json({ subtasks });
    }

    const systemInstruction = `You are a master task decomposer. Break down the task into 4-7 actionable, sequential, bite-sized subtasks.
Each subtask must have estimatedTime (in minutes), priority, and potential dependency names (list of other subtask names produced here).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Break down the goal: "${taskName}" which has total duration of ${duration || 2} hours.`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Actionable name of the subtask" },
              estimatedTime: { type: Type.INTEGER, description: "Estimated completion time in minutes" },
              priority: { type: Type.STRING, enum: ["high", "medium", "low"] },
              dependencies: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Names of subtasks in this list that must be done first" }
            },
            required: ["name", "estimatedTime", "priority"]
          }
        }
      }
    });

    const subtasks = JSON.parse(response.text || "[]");
    res.json({ subtasks });
  } catch (error: any) {
    console.error("Breakdown Task Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 4. Deadline Risk Prediction
app.post("/api/gemini/risk-prediction", async (req, res) => {
  try {
    const { tasks, profile } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      const activeTasks = Array.isArray(tasks) ? tasks.filter((t: any) => t.status !== 'completed') : [];
      const overallRiskScore = Math.min(100, activeTasks.length * 18);
      const probabilityOfMissList = activeTasks.map((t: any) => ({
        taskId: t.id,
        taskName: t.name,
        probability: t.priority === 'high' ? 70 : 40,
        reason: t.priority === 'high' 
          ? "High priority assignment has colliding deadlines, raising stress thresholds."
          : "Workload conflict detected. Recommend re-distributing slots."
      }));

      const fallbackAudit = {
        overallRiskScore,
        probabilityOfMissList,
        suggestedMitigations: [
          "Auto-shift lower priority deadlines by 24h",
          "Formulate deep work Pomodoro focus sprints",
          "Cap high-effort study sessions to 45 mins"
        ],
        impossibleScheduleDetected: overallRiskScore > 40,
        resolutionPlan: "Immediate risk mitigation recommended. Click 'Auto-Solve Schedule Conflicts' to let AI balance clashing workload bounds."
      };
      return res.json(fallbackAudit);
    }

    const systemInstruction = `You are an expert workload auditor and psychologist. Assess user's task overload.
Identify burnout indicators, workload clashes, and predict high probabilities of missing deadlines.
Flag impossible schedules (e.g. 20 hours of work due in 24 hours).
Produce a highly actionable plan.`;

    const prompt = `Current Tasks: ${JSON.stringify(tasks)}
User Profile: Working hours: ${profile?.workingHoursStart || "09:00"} - ${profile?.workingHoursEnd || "18:00"}. Focus session cap: ${profile?.focusDuration || 25} mins.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallRiskScore: { type: Type.INTEGER, description: "Burnout/Workload score from 0-100" },
            probabilityOfMissList: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING },
                  taskName: { type: Type.STRING },
                  probability: { type: Type.INTEGER, description: "Risk probability from 0-100" },
                  reason: { type: Type.STRING, description: "Detailed clinical/workload cause" }
                },
                required: ["taskId", "taskName", "probability", "reason"]
              }
            },
            suggestedMitigations: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Steps to reduce load immediately" },
            impossibleScheduleDetected: { type: Type.BOOLEAN },
            resolutionPlan: { type: Type.STRING, description: "Emergency stress reliever and task trimming advice" }
          },
          required: ["overallRiskScore", "probabilityOfMissList", "suggestedMitigations", "impossibleScheduleDetected", "resolutionPlan"]
        }
      }
    });

    const analysis = JSON.parse(response.text || "{}");
    res.json(analysis);
  } catch (error: any) {
    console.error("Risk Prediction Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 5. Procrastination Coach
app.post("/api/gemini/procrastination-coach", async (req, res) => {
  try {
    const { task, coachingStyle } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      const fallbackReport = {
        behavioralAnalysis: `Procrastinating on "${task?.name || "this task"}" is a natural response to task density stress. Breaking it into small slots mitigates friction.`,
        motivationalQuote: "A master of procrastination is simply a master of starting tomorrow. Let's make today count.",
        actionableSteps: [
          "Open your work workspace and type just one line or sentence.",
          "Close all secondary social browser tabs for exactly 10 minutes.",
          "Run a 20-minute focus timer in the Focus Coach panel."
        ],
        alternativeTime: "Tonight at 08:30 PM"
      };
      return res.json(fallbackReport);
    }

    const styleGuide = {
      tough_love: "Be a strict, direct, zero-excuses commander. Call out procrastination but push them forward.",
      nurturing: "Be a warm, deeply empathetic, compassionate mentor. Validate their feelings of overwhelm and gently encourage them.",
      analytical: "Be a systematic, logical, behavior-scientist. Break down their block into cognitive elements and solve with logic.",
      hyper_startup: "Be a high-energy Y-Combinator accelerator partner. Build momentum, tell them to 'ship it', iterate, and go fast!"
    }[coachingStyle as 'tough_love'|'nurturing'|'analytical'|'hyper_startup'] || "Be a supportive and smart productivity coach.";

    const systemInstruction = `You are an AI behavior coach. A user has postponed/skipped the task "${task?.name || "Important Work"}".
Your style is: ${styleGuide}
Diagnose why they might be procrastinating, offer a tailored quote, suggest 3 immediate low-friction micro-actions (less than 5 mins to start), and an alternative time.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Task Details: ${JSON.stringify(task)}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            behavioralAnalysis: { type: Type.STRING },
            motivationalQuote: { type: Type.STRING },
            actionableSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            alternativeTime: { type: Type.STRING, description: "Suggested alternative time slot" }
          },
          required: ["behavioralAnalysis", "motivationalQuote", "actionableSteps", "alternativeTime"]
        }
      }
    });

    const report = JSON.parse(response.text || "{}");
    res.json(report);
  } catch (error: any) {
    console.error("Procrastination Coach Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 6. Study Guide Generator (PDF/Notes Parser)
app.post("/api/gemini/study-helper", async (req, res) => {
  try {
    const { content, fileName } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Content/Topic is required" });
    }

    const ai = getGeminiClient();
    if (!ai) {
      const fallbackGuide = {
        summary: `Tailored Study Guide generated for ${fileName || "Topic Focus"}. Core revision outline maps critical definitions and flashcard milestones.`,
        notes: [
          { title: "Core Foundations Study Note", content: "### Essential Concepts\n\n- **Importance**: High scoring potential in exams.\n- **Primary Principles**: Normalization rules, system optimization, algorithmic complexity.\n- **Definitions**: Critical paths, priority bottlenecks." },
          { title: "Advanced Practical Practice", content: "### Practice Guidelines\n\n- Build mini-projects, review diagnostic logs.\n- Memorize index lookups, query paths, and BFS/DFS traversal schemas." }
        ],
        flashcards: [
          { question: "What is the primary constraint of execution scaling?", answer: "Latency overhead and thread execution bottlenecks." },
          { question: "State the primary key to beating procrastination.", answer: "Taking micro-actions (under 5 mins) to build immediate neural momentum." }
        ],
        quizzes: [
          { question: "Which algorithm ensures optimal traversal in unweighted graphs?", options: ["DFS", "BFS", "Dijkstra", "Bellman-Ford"], correctOptionIndex: 1, explanation: "BFS explores neighbors level-by-level, ensuring shortest path detection in unweighted layouts." }
        ],
        plan: {
          timeline: [
            { topic: "Foundational Revision segment", duration: "30 mins", focus: "Basic theory structures" },
            { topic: "Practical evaluation and Quiz trial", duration: "30 mins", focus: "Solve practice flashcards" }
          ],
          actionItems: ["Recite notes twice", "Practice BFS graph layouts on paper"],
          keyTopics: ["BFS Graph traversal", "Priority queueing"]
        }
      };
      return res.json(fallbackGuide);
    }

    const systemInstruction = `You are an elite academic tutor.
Take the uploaded study text/topic and build:
- A high level summary
- Markdown study notes
- Tailored interactive flashcards (question & answer)
- Quizzes (multiple choice, correct answers, explanation)
- A revision study plan timeline

Format your output strictly to the requested JSON schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Study Material from file/topic "${fileName || "Syllabus Plan"}":\n\n${content}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            notes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING, description: "In-depth markdown content" }
                },
                required: ["title", "content"]
              }
            },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING }
                },
                required: ["question", "answer"]
              }
            },
            quizzes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctOptionIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctOptionIndex", "explanation"]
              }
            },
            plan: {
              type: Type.OBJECT,
              properties: {
                timeline: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      topic: { type: Type.STRING },
                      duration: { type: Type.STRING },
                      focus: { type: Type.STRING }
                    },
                    required: ["topic", "duration", "focus"]
                  }
                },
                actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
                keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["timeline", "actionItems", "keyTopics"]
            }
          },
          required: ["summary", "notes", "flashcards", "quizzes", "plan"]
        }
      }
    });

    const guide = JSON.parse(response.text || "{}");
    res.json(guide);
  } catch (error: any) {
    console.error("Study Helper Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 7. Contextual Chat Coach
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { messages, tasks, profile, query } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      let textResponse = "I'm ready to keep you on track! Let me know which assignment you're stuck on, and let's break it down or reschedule it to avoid stress.";
      const q = (query || "").toLowerCase();
      if (q.includes("prioritize") || q.includes("help") || q.includes("what to do")) {
        textResponse = `Looking at your active list, you should focus on **${tasks[0]?.name || "Revise DBMS"}** immediately. It is marked as high priority. Let's do a 20-minute focus sprint!`;
      } else if (q.includes("stress") || q.includes("burnout") || q.includes("impossible")) {
        textResponse = "I see your workload is extremely dense. Try running the **Impossible Schedule Guard** audit in the Task Breakdown tab. I can auto-shift clashing deadlines for you!";
      }
      return res.json({ text: textResponse });
    }

    const systemInstruction = `You are a real-time smart productivity assistant.
The user is working hard to beat deadlines.
You have the full context of their tasks and working patterns:
Tasks: ${JSON.stringify(tasks || [])}
User Profile: ${JSON.stringify(profile || {})}

Offer highly motivational, specific, non-vague coaching.
Answer questions directly. Suggest task adjustments if appropriate.
Keep answers concise, scannable, and extremely punchy.`;

    // Construct simple context
    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      config: { systemInstruction }
    });

    const response = await chat.sendMessage({ message: query || "What should I prioritize right now?" });
    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 8. TTS Voice Coaching Generation
app.post("/api/gemini/tts", async (req, res) => {
  try {
    const { text, voice } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({ audio: "UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA" });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say with extreme high energy and startup enthusiasm: ${text || "Let's crush this deadline!"}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({ audio: base64Audio });
    } else {
      res.status(500).json({ error: "Could not generate speech" });
    }
  } catch (error: any) {
    console.error("TTS Error:", error);
    res.status(500).json({ error: error.message });
  }
});


// Serve Static Assets in production, mount Vite in development
(async () => {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
})();
