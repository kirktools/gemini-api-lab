import { createGenAIClient, runTimed } from "../../client.js";

export interface ImageEditParams {
  apiKey: string;
  model?: string;
  prompt: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function runPaidImageEdit(params: ImageEditParams) {
  const model = params.model || "gemini-nano-banana-2.1";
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

    const interaction = await ai.interactions.create({
      model,
      input,
      response_modalities: ["image", "text"],
      store: false,
    });

    const image = interaction.output_image;
    return {
      data: {
        imageBase64: image?.data ?? "",
        mimeType: image?.mime_type || "image/png",
        text: interaction.output_text ?? "",
      },
      usage: interaction.usage,
      raw: {
        id: interaction.id,
        status: interaction.status,
        hasImage: Boolean(image?.data),
        mimeType: image?.mime_type || null,
        text: interaction.output_text ?? "",
        usage: interaction.usage,
      },
    };
  });
}
