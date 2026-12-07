import "dotenv/config";
import { resolveApiKey } from "./client.js";
import { runTextMultimodal } from "./scenarios/free/textMultimodal.js";
import { runDecisions } from "./scenarios/free/decisions.js";
import { runEmbeddings } from "./scenarios/free/embeddings.js";
import { runTts } from "./scenarios/free/tts.js";
import { runAntigravityAgent } from "./scenarios/free/agentsRobotics.js";

const target = process.argv[2];

async function main() {
  if (!target || target === "help") {
    console.log("Usage: pnpm scenario <text|decisions|embeddings|tts|antigravity>");
    process.exit(0);
  }

  const apiKey = resolveApiKey();

  if (target === "text") {
    const res = await runTextMultimodal({
      apiKey,
      model: "gemini-3.5-flash-lite",
      systemInstruction: "Translate software UI text into concise, natural Simplified Chinese.",
      prompt: "Investigate the question against primary sources, not a secondary write-up of them.",
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (target === "decisions") {
    const res = await runDecisions({
      apiKey,
      input: "git rebase -i HEAD~3 && pnpm test",
      questions: {
        is_command: { type: "noul", instructions: "Is this text a terminal/shell command?" },
        category: {
          type: "choice",
          instructions: "Classify this clipboard snippet.",
          criteria: {
            code: "Source code or shell command",
            url: "Web link or URL",
            prose: "Natural language paragraph",
            secret: "API key, password, or token",
          },
        },
      },
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (target === "embeddings") {
    const res = await runEmbeddings({
      apiKey,
      model: "gemini-embedding-2",
      query: "macOS 截屏并翻译图片里的英文",
      documents: [
        "Screenshot app supports OCR and AI translation for selected screen regions.",
        "How to bake sourdough bread at home.",
        "Hotkey plugin translates clipboard text with a single keyboard shortcut.",
      ],
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (target === "tts") {
    const res = await runTts({
      apiKey,
      model: "gemini-3.8-flash-lite-tts",
      text: "Hello Kirk! Welcome to Gemini API Lab.",
      style: "Friendly and clear",
    });
    console.log({
      ok: res.ok,
      model: res.model,
      durationMs: res.durationMs,
      mimeType: res.data.mimeType,
      audioBase64Length: res.data.audioBase64.length,
    });
    return;
  }

  if (target === "antigravity") {
    const res = await runAntigravityAgent({
      apiKey,
      prompt: "Compute the first 10 Fibonacci numbers using Python and return only the list.",
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  console.error(`Unknown scenario: ${target}`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
