import { createGenAIClient, runTimed } from "../../client.js";

export interface MusicParams {
  apiKey: string;
  model?: string;
  prompt: string;
  bpm?: number;
  durationSeconds?: number;
}

function pcmToWavBuffer(pcmData: Buffer, sampleRate = 48000, channels = 2, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]);
}

export async function runMusicClip(params: MusicParams) {
  const model = params.model || "models/lyria-realtime-exp";
  const clipSeconds = Math.min(Math.max(params.durationSeconds ?? 5, 3), 10);

  return runTimed(model, async () => {
    const ai = createGenAIClient(params.apiKey, { apiVersion: "v1alpha" });
    const chunks: Buffer[] = [];
    let settled = false;

    const audioBuffer = await new Promise<Buffer>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | null = null;
      let sessionRef: { close: () => void } | null = null;

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        try {
          sessionRef?.close();
        } catch {
          // ignore
        }
        if (err) {
          reject(err);
        } else if (chunks.length === 0) {
          reject(new Error("未收到 Lyria RealTime 音频块，请稍后重试或检查该模型在当前账号的可用性。"));
        } else {
          resolve(Buffer.concat(chunks));
        }
      };

      ai.live.music
        .connect({
          model,
          callbacks: {
            onmessage: (msg) => {
              const audioChunks = msg.serverContent?.audioChunks ?? [];
              for (const chunk of audioChunks) {
                if (chunk.data) {
                  chunks.push(Buffer.from(chunk.data, "base64"));
                }
              }
            },
            onerror: (err) => {
              finish(new Error(err.message || "Lyria RealTime 连接失败"));
            },
            onclose: () => {
              finish();
            },
          },
        })
        .then(async (session) => {
          sessionRef = session;
          await session.setWeightedPrompts({
            weightedPrompts: [{ text: params.prompt, weight: 1.0 }],
          });
          if (params.bpm) {
            await session.setMusicGenerationConfig({
              musicGenerationConfig: { bpm: params.bpm },
            });
          }
          await session.play();
          timer = setTimeout(() => finish(), clipSeconds * 1000 + 2500);
        })
        .catch((err) => finish(err instanceof Error ? err : new Error(String(err))));
    });

    const wav = pcmToWavBuffer(audioBuffer, 48000, 2, 16);
    return {
      data: {
        audioBase64: wav.toString("base64"),
        mimeType: "audio/wav",
        pcmBytes: audioBuffer.length,
        approxSeconds: Number((audioBuffer.length / (48000 * 2 * 2)).toFixed(1)),
      },
      raw: {
        model,
        prompt: params.prompt,
        bpm: params.bpm ?? null,
        pcmBytes: audioBuffer.length,
      },
    };
  });
}
