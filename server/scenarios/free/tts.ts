import { createGenAIClient, runTimed } from "../../client.js";

export interface TtsParams {
  apiKey: string;
  model: string;
  text: string;
  style?: string;
  voice?: string;
}

export async function runTts(params: TtsParams) {
  return runTimed(params.model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const styledPrompt = params.style?.trim()
      ? `[Style: ${params.style.trim()}]\n${params.text}`
      : params.text;

    const interaction = await ai.interactions.create({
      model: params.model,
      input: styledPrompt,
      response_modalities: ["audio"],
      ...(params.voice?.trim()
        ? {
            generation_config: {
              speech_config: [{ voice: params.voice.trim() }],
            } as never,
          }
        : {}),
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error("模型未返回音频数据（output_audio 为空），请查看原始响应或更换 TTS 模型。");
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
