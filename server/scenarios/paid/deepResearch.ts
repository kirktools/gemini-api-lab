import { assertModelAllowed, createGenAIClient, runTimed } from "../../client.js";

export interface StartDeepResearchParams {
  apiKey: string;
  agent?: string;
  prompt: string;
}

export async function startDeepResearch(params: StartDeepResearchParams) {
  const agent = params.agent || "deep-research-preview-04-2026";
  return runTimed(agent, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const interaction = await ai.interactions.create({
      agent,
      input: params.prompt,
      background: true,
    });

    return {
      data: {
        interactionId: interaction.id,
        status: interaction.status,
        text: interaction.output_text ?? "",
      },
      usage: interaction.usage,
      raw: interaction,
    };
  });
}

export async function pollDeepResearch(params: { apiKey: string; interactionId: string }) {
  assertModelAllowed("deep-research-preview-04-2026");
  const startedAt = Date.now();
  const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
  const interaction = await ai.interactions.get(params.interactionId);

  return {
    ok: true as const,
    model: "deep-research",
    durationMs: Date.now() - startedAt,
    data: {
      interactionId: interaction.id,
      status: interaction.status,
      text: interaction.output_text ?? "",
    },
    usage: interaction.usage,
    raw: interaction,
  };
}
