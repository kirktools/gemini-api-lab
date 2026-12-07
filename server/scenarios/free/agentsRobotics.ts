import { createGenAIClient, runTimed } from "../../client.js";

export interface AntigravityAgentParams {
  apiKey: string;
  prompt: string;
}

export async function runAntigravityAgent(params: AntigravityAgentParams) {
  const agent = "antigravity-preview-09-2026";
  return runTimed(agent, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const interaction = await ai.interactions.create(
      {
        agent,
        input: params.prompt,
        environment: "remote" as never,
      },
      { timeout: 90_000 },
    );

    const steps = ((interaction as unknown as { steps?: Array<{ type?: string }> }).steps ?? []).map(
      (s) => s.type || "step",
    );

    return {
      data: {
        text: interaction.output_text ?? "",
        interactionId: interaction.id,
        status: interaction.status,
        steps,
      },
      usage: interaction.usage,
      raw: interaction,
    };
  });
}

export interface RoboticsSpatialParams {
  apiKey: string;
  prompt: string;
  imageBase64: string;
  imageMimeType: string;
}

export async function runRoboticsSpatial(params: RoboticsSpatialParams) {
  const model = "gemini-robotics-er-1.5-preview";
  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const interaction = await ai.interactions.create({
      model,
      input: [
        {
          type: "image",
          data: params.imageBase64,
          mime_type: params.imageMimeType as "image/png" | "image/jpeg" | "image/webp",
        },
        {
          type: "text",
          text: params.prompt,
        },
      ],
      store: false,
    });

    return {
      data: {
        text: interaction.output_text ?? "",
        interactionId: interaction.id,
      },
      usage: interaction.usage,
      raw: interaction,
    };
  });
}
