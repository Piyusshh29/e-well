const { GoogleGenAI } = require("@google/genai");

const MODEL_CANDIDATES = [
  process.env.GEMINI_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
].filter(Boolean);

const localSteps = (overview) => {
  const steps = [];
  const dated = overview.hotspot?.datedHottest;
  const timed = overview.hotspot?.hottest;
  const topTrigger = overview.triggers?.[0]?.name;

  if (dated) {
    steps.push(`Keep ${dated.department} lighter on ${dated.day} during ${dated.slot.toLowerCase()}.`);
  } else if (timed) {
    steps.push(`Keep ${timed.department} lighter in the ${timed.slot.toLowerCase()}.`);
  }

  if (overview.highStress && overview.logged && overview.highStress / overview.logged >= 0.4) {
    steps.push("Reduce assignment load this week. Many students are highly stressed.");
  } else if (topTrigger === "Work") {
    steps.push("Spread deadlines. Work is the main stress trigger.");
  }

  if (overview.examWeek) {
    steps.push("Keep exam-week days lighter and avoid extra tests.");
  }

  if (steps.length < 3) {
    steps.push("Check the hotspot grid before adding new work.");
  }
  if (steps.length < 3) {
    steps.push("Share a short recovery reminder with the busy branches.");
  }

  return steps.slice(0, 3);
};

const extractText = (response) => {
  if (!response) return "";
  if (typeof response.text === "string") return response.text;
  if (typeof response.output_text === "string") return response.output_text;
  const parts = response.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts.map((part) => part.text || "").join("");
  }
  return "";
};

const askGemini = async (overview) => {
  if (!process.env.GEMINI_API_KEY) return null;

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const prompt = [
    "You help a college teacher plan student workload.",
    "Use only the anonymous campus counts below.",
    "Never mention or guess student names, emails, or individual scores.",
    "Give exactly 3 short next steps a teacher can do this week.",
    "One step per line. No numbering. No extra intro.",
    JSON.stringify({
      students: overview.students,
      logged: overview.logged,
      highStress: overview.highStress,
      averageStress: overview.averageStress,
      examWeek: overview.examWeek,
      departments: overview.departments,
      triggers: overview.triggers,
      hottestTime: overview.hotspot?.hottest || null,
      hottestDate: overview.hotspot?.datedHottest || null,
      dateHotspots: overview.hotspot?.dates || [],
    }),
  ].join("\n");

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({ model, contents: prompt });
      const text = extractText(response).trim();
      const steps = text
        .split("\n")
        .map((line) => line.replace(/^[-*\d.\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, 3);
      if (steps.length) return steps;
    } catch (error) {
      console.error(`Teacher advice model ${model} failed:`, error.message);
    }
  }

  return null;
};

const buildTeacherAdvice = async (overview) => {
  const fallback = localSteps(overview);
  try {
    const aiSteps = await askGemini(overview);
    if (aiSteps?.length) {
      return { source: "ai", steps: aiSteps };
    }
  } catch (error) {
    console.error("Teacher advice error:", error.message);
  }
  return { source: "local", steps: fallback };
};

module.exports = { buildTeacherAdvice, localSteps };
