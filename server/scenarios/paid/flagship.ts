import { createGenAIClient, runTimed } from "../../client.js";

export interface PaidFlagshipParams {
  apiKey: string;
  model: string;
  prompt: string;
  systemInstruction?: string;
  thinkingLevel?: "low" | "medium" | "high";
}

export async function runPaidFlagship(params: PaidFlagshipParams) {
  const model = params.model || "gemini-4-neon";
  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const interaction = await ai.interactions.create(
      {
        model,
        input: params.prompt,
        ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
        ...(params.thinkingLevel
          ? {
              generation_config: {
                thinking_level: params.thinkingLevel,
              } as never,
            }
          : {}),
        store: false,
      },
      { timeout: 120_000 },
    );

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
