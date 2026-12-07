import { createGenAIClient, runTimed } from "../../client.js";

export interface TranscribeParams {
  apiKey: string;
  model?: string;
  audioBase64: string;
  mimeType: string;
  mode?: "smart" | "verbatim";
  languageHint?: string;
}

export async function runTranscribe(params: TranscribeParams) {
  const model = params.model || "gemini-3.5-transcribe";
  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const instruction =
      params.mode === "verbatim"
        ? "Transcribe this audio verbatim, preserving filler words and exact phrasing."
        : "Transcribe this audio cleanly with proper punctuation and paragraph breaks.";
    const hint = params.languageHint?.trim()
      ? ` Primary language hint: ${params.languageHint.trim()}.`
      : "";

    const interaction = await ai.interactions.create({
      model,
      input: [
        {
          type: "audio",
          data: params.audioBase64,
          mime_type: params.mimeType as "audio/wav" | "audio/mp3" | "audio/webm" | "audio/ogg",
        },
        {
          type: "text",
          text: instruction + hint,
        },
      ],
      store: false,
    });

    return {
      data: {
        transcript: interaction.output_text ?? "",
        interactionId: interaction.id,
      },
      usage: interaction.usage,
      raw: interaction,
    };
  });
}
