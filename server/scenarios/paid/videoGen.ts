import { createGenAIClient, runTimed } from "../../client.js";

export interface PaidVideoParams {
  apiKey: string;
  model?: string;
  prompt: string;
  imageBase64?: string;
  imageMimeType?: string;
}

function extractVideoOutput(interaction: unknown): { data?: string; uri?: string; mimeType: string } {
  const anyInt = interaction as {
    output_video?: { data?: string; uri?: string; mime_type?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; uri?: string; mime_type?: string }>;
    }>;
  };

  if (anyInt.output_video?.data || anyInt.output_video?.uri) {
    return {
      data: anyInt.output_video.data,
      uri: anyInt.output_video.uri,
      mimeType: anyInt.output_video.mime_type || "video/mp4",
    };
  }

  for (const step of anyInt.steps ?? []) {
    if (step.type !== "model_output") continue;
    for (const part of step.content ?? []) {
      if (part.type === "video" && (part.data || part.uri)) {
        return {
          data: part.data,
          uri: part.uri,
          mimeType: part.mime_type || "video/mp4",
        };
      }
    }
  }

  return { mimeType: "video/mp4" };
}

export async function runPaidVideoGen(params: PaidVideoParams) {
  const model = params.model || "gemini-omni-1.2-flash";
  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const input =
      params.imageBase64 && params.imageMimeType
        ? [
            {
              type: "image" as const,
              data: params.imageBase64,
              mime_type: params.imageMimeType as "image/png" | "image/jpeg" | "image/webp",
            },
            { type: "text" as const, text: params.prompt },
          ]
        : params.prompt;

    const interaction = await ai.interactions.create(
      {
        model,
        input,
        response_modalities: ["video"] as never,
        store: false,
      },
      { timeout: 180_000 },
    );

    const video = extractVideoOutput(interaction);
    return {
      data: {
        videoBase64: video.data ?? "",
        videoUri: video.uri ?? "",
        mimeType: video.mimeType,
        text: interaction.output_text ?? "",
      },
      usage: interaction.usage,
      raw: {
        id: interaction.id,
        status: interaction.status,
        hasVideoData: Boolean(video.data),
        videoUri: video.uri ?? null,
        mimeType: video.mimeType,
        usage: interaction.usage,
      },
    };
  });
}
