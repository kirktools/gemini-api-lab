import { createGenAIClient, runTimed } from "../../client.js";

export interface DecisionsParams {
  apiKey: string;
  model?: string;
  input: string;
  questions: Record<
    string,
    | { type: "noul"; instructions: string }
    | { type: "choice"; instructions: string; criteria: Record<string, string> }
    | { type: "score"; instructions: string; criteria: string[] }
  >;
}

export async function runDecisions(params: DecisionsParams) {
  const model = params.model || "gemini-decision-1";
  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1beta" });
    const response = await ai.decisions.create({
      model,
      input: params.input,
      questions: params.questions as never,
    });

    return {
      data: {
        answers: response.answers ?? {},
      },
      usage: response.usage,
      raw: response,
    };
  });
}
