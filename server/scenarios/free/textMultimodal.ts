import { createGenAIClient, runTimed } from "../../client.js";

export interface TextMultimodalParams {
  apiKey: string;
  model: string;
  prompt: string;
  systemInstruction?: string;
  imageBase64?: string;
  imageMimeType?: string;
  jsonSchema?: Record<string, unknown>;
}

export async function runTextMultimodal(params: TextMultimodalParams) {
  return runTimed(params.model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const input =
      params.imageBase64 && params.imageMimeType
        ? [
            { type: "text" as const, text: params.prompt },
            {
              type: "image" as const,
              data: params.imageBase64,
              mime_type: params.imageMimeType as "image/png" | "image/jpeg" | "image/webp",
            },
          ]
        : params.prompt;

    const interaction = await ai.interactions.create({
      model: params.model,
      input,
      ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
      ...(params.jsonSchema ? { response_format: params.jsonSchema } : {}),
      store: false,
    });

    return {
      data: {
        text: interaction.output_text ?? "",
        interactionId: interaction.id,
        status: interaction.status,
      },
      usage: interaction.usage,
      raw: interaction,
    };
  });
}
