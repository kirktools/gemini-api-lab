import { createGenAIClient, runTimed } from "../../client.js";

export interface PaidMusicOfflineParams {
  apiKey: string;
  model?: string;
  prompt: string;
}

export async function runPaidMusicOffline(params: PaidMusicOfflineParams) {
  const model = params.model || "lyria-3.5";
  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const interaction = await ai.interactions.create(
      {
        model,
        input: params.prompt,
        response_modalities: ["audio"],
        store: false,
      },
      { timeout: 120_000 },
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error("模型未返回音乐音频数据（output_audio 为空），请检查原始响应。");
    }

    return {
      data: {
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        text: interaction.output_text ?? "",
      },
      usage: interaction.usage,
      raw: {
        id: interaction.id,
        status: interaction.status,
        mimeType: audio.mime_type || "audio/wav",
        audioBase64Length: audio.data.length,
        usage: interaction.usage,
      },
    };
  });
}
