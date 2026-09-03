import { Task, UserProfile, ScheduleItem, StudyMaterial, ProcrastinationReport, DeadlineRisk } from "../types";

export async function parseTasksWithAI(prompt: string, todayDate: string): Promise<Partial<Task>[]> {
  const response = await fetch("/api/gemini/parse-tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, todayDate }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to parse tasks");
  }
  const data = await response.json();
  return data.tasks;
}

export async function generateScheduleWithAI(tasks: Task[], todayDate: string, profile: UserProfile): Promise<ScheduleItem[]> {
  const response = await fetch("/api/gemini/generate-schedule", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tasks, todayDate, profile }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to generate schedule");
  }
  const data = await response.json();
  return data.schedule;
}

export async function breakdownTaskWithAI(taskName: string, duration: number): Promise<any[]> {
  const response = await fetch("/api/gemini/breakdown-task", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskName, duration }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to breakdown task");
  }
  const data = await response.json();
  return data.subtasks;
}

export async function predictDeadlineRisksWithAI(tasks: Task[], profile: UserProfile): Promise<DeadlineRisk> {
  const response = await fetch("/api/gemini/risk-prediction", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tasks, profile }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to predict risks");
  }
  return await response.json();
}

export async function coachProcrastinationWithAI(task: Task, coachingStyle: string): Promise<ProcrastinationReport> {
  const response = await fetch("/api/gemini/procrastination-coach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task, coachingStyle }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to get coaching details");
  }
  return await response.json();
}

export async function processStudyMaterialWithAI(content: string, fileName: string): Promise<StudyMaterial> {
  const response = await fetch("/api/gemini/study-helper", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, fileName }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to process study material");
  }
  return await response.json();
}

export async function askChatCoachWithAI(query: string, messages: any[], tasks: Task[], profile: UserProfile): Promise<string> {
  const response = await fetch("/api/gemini/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, messages, tasks, profile }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to query chat assistant");
  }
  const data = await response.json();
  return data.text;
}

export async function speakTextWithAI(text: string, voice: string = 'Kore'): Promise<string> {
  const response = await fetch("/api/gemini/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Failed to synthesize speech");
  }
  const data = await response.json();
  return data.audio; // returns base64 PCM data
}
