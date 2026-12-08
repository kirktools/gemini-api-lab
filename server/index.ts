import "dotenv/config";
import http from "node:http";
import express from "express";
import { WebSocketServer } from "ws";
import { FREE_SCENARIOS, PAID_CATEGORIES } from "../shared/catalog.js";
import {
  formatErrorResponse,
  hasEnvApiKey,
  hasPaidEnvApiKey,
  isPaidModelsAllowed,
  resolveApiKey,
  resolvePaidApiKey,
} from "./client.js";
import { runTextMultimodal } from "./scenarios/free/textMultimodal.js";
import { runDecisions } from "./scenarios/free/decisions.js";
import { runEmbeddings } from "./scenarios/free/embeddings.js";
import { runTts } from "./scenarios/free/tts.js";
import { runTranscribe } from "./scenarios/free/transcribe.js";
import { attachLiveWebSocketProxy } from "./scenarios/free/liveProxy.js";
import { runMusicClip } from "./scenarios/free/music.js";
import { runAntigravityAgent, runRoboticsSpatial } from "./scenarios/free/agentsRobotics.js";
import { runPaidImageEdit } from "./scenarios/paid/imageEdit.js";
import { runPaidFlagship } from "./scenarios/paid/flagship.js";
import { runPaidVideoGen } from "./scenarios/paid/videoGen.js";
import { runPaidMusicOffline } from "./scenarios/paid/musicOffline.js";
import { pollDeepResearch, startDeepResearch } from "./scenarios/paid/deepResearch.js";

const app = express();
app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    hasEnvApiKey: hasEnvApiKey(),
    hasPaidEnvApiKey: hasPaidEnvApiKey(),
    allowPaidModels: isPaidModelsAllowed(),
  });
});

app.get("/api/catalog", (_req, res) => {
  res.json({
    ok: true,
    freeScenarios: FREE_SCENARIOS,
    paidCategories: PAID_CATEGORIES,
    hasEnvApiKey: hasEnvApiKey(),
    hasPaidEnvApiKey: hasPaidEnvApiKey(),
    allowPaidModels: isPaidModelsAllowed(),
  });
});

app.post("/api/free/text-multimodal", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { model, prompt, systemInstruction, imageBase64, imageMimeType, jsonSchema } = req.body;
    const result = await runTextMultimodal({
      apiKey,
      model: model || "gemini-3.5-flash-lite",
      prompt,
      systemInstruction,
      imageBase64,
      imageMimeType,
      jsonSchema,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/decisions", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { model, input, questions } = req.body;
    const result = await runDecisions({ apiKey, model, input, questions });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/embeddings", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { model, query, documents } = req.body;
    const result = await runEmbeddings({
      apiKey,
      model: model || "gemini-embedding-2",
      query,
      documents: Array.isArray(documents) ? documents : [],
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/tts", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { model, text, style, voice } = req.body;
    const result = await runTts({
      apiKey,
      model: model || "gemini-3.8-flash-lite-tts",
      text,
      style,
      voice,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/transcribe", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { model, audioBase64, mimeType, mode, languageHint } = req.body;
    const result = await runTranscribe({
      apiKey,
      model,
      audioBase64,
      mimeType,
      mode,
      languageHint,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/music", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { model, prompt, bpm, durationSeconds } = req.body;
    const result = await runMusicClip({
      apiKey,
      model,
      prompt,
      bpm,
      durationSeconds,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/agents", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { prompt } = req.body;
    const result = await runAntigravityAgent({ apiKey, prompt });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/free/robotics", async (req, res) => {
  try {
    const apiKey = resolveApiKey(req);
    const { prompt, imageBase64, imageMimeType } = req.body;
    const result = await runRoboticsSpatial({
      apiKey,
      prompt,
      imageBase64,
      imageMimeType,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/paid/image-edit", async (req, res) => {
  try {
    const apiKey = resolvePaidApiKey(req);
    const { model, prompt, imageBase64, imageMimeType } = req.body;
    const result = await runPaidImageEdit({
      apiKey,
      model,
      prompt,
      imageBase64,
      imageMimeType,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/paid/flagship", async (req, res) => {
  try {
    const apiKey = resolvePaidApiKey(req);
    const { model, prompt, systemInstruction, thinkingLevel } = req.body;
    const result = await runPaidFlagship({
      apiKey,
      model,
      prompt,
      systemInstruction,
      thinkingLevel,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/paid/video", async (req, res) => {
  try {
    const apiKey = resolvePaidApiKey(req);
    const { model, prompt, imageBase64, imageMimeType } = req.body;
    const result = await runPaidVideoGen({
      apiKey,
      model,
      prompt,
      imageBase64,
      imageMimeType,
    });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/paid/music-offline", async (req, res) => {
  try {
    const apiKey = resolvePaidApiKey(req);
    const { model, prompt } = req.body;
    const result = await runPaidMusicOffline({ apiKey, model, prompt });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.post("/api/paid/deep-research", async (req, res) => {
  try {
    const apiKey = resolvePaidApiKey(req);
    const { agent, prompt } = req.body;
    const result = await startDeepResearch({ apiKey, agent, prompt });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

app.get("/api/paid/deep-research/:id", async (req, res) => {
  try {
    const apiKey = resolvePaidApiKey(req);
    const result = await pollDeepResearch({ apiKey, interactionId: req.params.id });
    res.json(result);
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    res.status(status).json(body);
  }
});

const port = Number(process.env.PORT || 8787);
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws/live" });
attachLiveWebSocketProxy(wss);

server.listen(port, "127.0.0.1", () => {
  console.log(`[gemini-api-lab] API server listening on http://127.0.0.1:${port}`);
  console.log(
    `[gemini-api-lab] Free Tier Guard: ${isPaidModelsAllowed() ? "OFF (paid models enabled)" : "ON (free models only)"}`,
  );
  console.log(
    `[gemini-api-lab] .env GEMINI_API_KEY (free): ${hasEnvApiKey() ? "configured" : "not set"}`,
  );
  console.log(
    `[gemini-api-lab] .env GEMINI_PAID_API_KEY (paid): ${hasPaidEnvApiKey() ? "configured" : "not set"}`,
  );
});
