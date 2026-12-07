import { createGenAIClient, runTimed } from "../../client.js";

export interface EmbeddingsParams {
  apiKey: string;
  model: string;
  query: string;
  documents: string[];
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function runEmbeddings(params: EmbeddingsParams) {
  return runTimed(params.model, async () => {
    const ai = createGenAIClient(params.apiKey);
    const docs = params.documents.map((d) => d.trim()).filter(Boolean);
    const allTexts = [params.query, ...docs];

    const responses = await Promise.all(
      allTexts.map((text) =>
        ai.models.embedContent({
          model: params.model,
          contents: text,
        }),
      ),
    );

    const vectors = responses.map((res) => res.embeddings?.[0]?.values ?? []);
    const queryVec = vectors[0] ?? [];
    const ranked = docs
      .map((text, index) => ({
        index,
        text,
        score: Number(cosineSimilarity(queryVec, vectors[index + 1] ?? []).toFixed(4)),
      }))
      .sort((a, b) => b.score - a.score);

    return {
      data: {
        dimensions: queryVec.length,
        ranked,
      },
      raw: {
        vectorCount: vectors.length,
        dimensions: queryVec.length,
        queryPreview: queryVec.slice(0, 8),
        ranked,
      },
    };
  });
}
