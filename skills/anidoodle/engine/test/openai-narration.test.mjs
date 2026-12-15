import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import WebSocket, { WebSocketServer } from "ws";
import { synth } from "../tools/narrate/providers/openai.mjs";

const key = "local-fixture-not-an-api-key";
const text = "Say exactly this: Héllo, world.";
const pcm = Buffer.from([1, 2, 3, 4, 5, 6]);
const send = (ws, type, fields = {}) => ws.send(JSON.stringify({ type, ...fields }));

async function fixture(t, onResponse) {
  // A real localhost handshake, never the paid API. A stray REST request fails closed.
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await once(server, "listening");
  const dir = mkdtempSync(join(tmpdir(), "anidoodle-openai-"));
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENAI_API_KEY;
  globalThis.fetch = () => { throw new Error("direct REST speech is retired; expected Realtime WebSocket"); };
  process.env.OPENAI_API_KEY = key;
  t.after(async () => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
    for (const client of server.clients) client.terminate();
    await new Promise((resolve) => server.close(resolve));
    rmSync(dir, { recursive: true, force: true });
  });
  const frames = [];
  let handshake;
  server.on("connection", (ws, request) => {
    handshake = { url: request.url, authorization: request.headers.authorization };
    send(ws, "session.created");
    ws.on("message", (data) => {
      const e = JSON.parse(data.toString());
      frames.push(e);
      if (e.type === "session.update") send(ws, "session.updated");
      if (e.type === "response.create") onResponse(ws);
    });
  });
  const raw = join(dir, "line.raw");
  const connect = (url, options) => new WebSocket(`ws://127.0.0.1:${server.address().port}${url.pathname}${url.search}`, options);
  return { frames, raw, call: (voice, timeoutMs) => synth({ text, raw, voice }, { connect, timeoutMs }), get handshake() { return handshake; } };
}

function completed(ws) {
  send(ws, "response.created", { response: { id: "r1" } });
  send(ws, "response.output_audio.delta", { response_id: "r1", delta: pcm.subarray(0, 2).toString("base64") });
  send(ws, "response.output_audio.delta", { response_id: "r1", delta: pcm.subarray(2).toString("base64") });
  send(ws, "response.output_audio.done", { response_id: "r1" });
  send(ws, "response.done", { response: { id: "r1", status: "completed" } });
}

test("default narration uses authenticated Realtime audio and returns the exact PCM in WAV", async (t) => {
  const f = await fixture(t, completed);
  const result = await f.call();
  assert.deepEqual(f.handshake, { url: "/v1/realtime?model=gpt-realtime-2.1-mini", authorization: `Bearer ${key}` });
  assert.deepEqual(f.frames.map((e) => e.type), ["session.update", "conversation.item.create", "response.create"]);
  assert.deepEqual(f.frames[0].session.audio.output, { format: { type: "audio/pcm", rate: 24000 }, voice: "alloy" });
  assert.equal(f.frames[1].item.content[0].text, text);
  assert.equal(result, `${f.raw}.wav`);
  const audio = readFileSync(result);
  assert.equal(audio.subarray(0, 4).toString(), "RIFF");
  assert.equal(audio.readUInt16LE(22), 1);
  assert.equal(audio.readUInt32LE(24), 24000);
  assert.equal(audio.readUInt16LE(34), 16);
  assert.equal(audio.readUInt32LE(40), pcm.length);
  assert.deepEqual(audio.subarray(44), pcm);
});

test("explicit legacy models migrate while the chosen voice, style, and speed pass through", async (t) => {
  const f = await fixture(t, completed);
  await f.call({ model: "gpt-4o-mini-tts-2025-03-20", name: "coral", instructions: "Calm and warm", speed: 1.25 });
  assert.equal(f.handshake.url, "/v1/realtime?model=gpt-realtime-2.1-mini");
  assert.equal(f.frames[0].session.audio.output.voice, "coral");
  assert.equal(f.frames[0].session.audio.output.speed, 1.25);
  assert.match(f.frames[0].session.instructions, /verbatim.*Calm and warm/s);
});

test("incomplete audio is not cached even if an audio.done event arrived", async (t) => {
  const f = await fixture(t, (ws) => {
    send(ws, "response.created", { response: { id: "r1" } });
    send(ws, "response.output_audio.delta", { response_id: "r1", delta: pcm.toString("base64") });
    send(ws, "response.output_audio.done", { response_id: "r1" });
    send(ws, "response.done", { response: { id: "r1", status: "incomplete" } });
  });
  await assert.rejects(f.call(), /incomplete/);
  assert.equal(existsSync(`${f.raw}.wav`), false);
});

test("timeout and retired voice errors never produce output or print the key", async (t) => {
  const f = await fixture(t, () => {});
  await assert.rejects(f.call({ name: "nova" }), /nova.*Realtime/);
  assert.equal(f.handshake, undefined);
  await assert.rejects(f.call({}, 80), (err) => /timed out/.test(err.message) && !err.message.includes(key));
  assert.equal(existsSync(`${f.raw}.wav`), false);
});


test("custom Realtime model, second response audio, and a disconnect are handled safely", async (t) => {
  const f = await fixture(t, (ws) => {
    send(ws, "response.created", { response: { id: "r1" } });
    send(ws, "response.output_audio.delta", { response_id: "other", delta: "AAAA" });
    send(ws, "response.output_audio.delta", { response_id: "r1", delta: pcm.toString("base64") });
    ws.close();
  });
  await assert.rejects(f.call({ model: "gpt-realtime-2.1" }), /closed before audio completed/);
  assert.equal(f.handshake.url, "/v1/realtime?model=gpt-realtime-2.1");
  assert.equal(existsSync(`${f.raw}.wav`), false);
});

test("the provider never relays cloud error text and refuses invalid PCM", async (t) => {
  let malformed = false;
  const f = await fixture(t, (ws) => {
    if (!malformed) return send(ws, "error", { error: { message: `${key} and private text` } });
    send(ws, "response.created", { response: { id: "r1" } });
    send(ws, "response.output_audio.delta", { response_id: "r1", delta: "AA==" });
    send(ws, "response.done", { response: { id: "r1", status: "completed" } });
  });
  await assert.rejects(f.call(), (err) => /rejected/.test(err.message) && !err.message.includes(key) && !err.message.includes("private text"));
  malformed = true;
  await assert.rejects(f.call(), /no complete PCM audio/);
  assert.equal(existsSync(`${f.raw}.wav`), false);
});

test("the old speed range above 1.5 still works with local processing", { skip: spawnSync("ffmpeg", ["-version"]).status !== 0 }, async (t) => {
  const oneSecond = Buffer.alloc(48000);
  for (let i = 0; i < 24000; i++) oneSecond.writeInt16LE(Math.round(Math.sin(i * Math.PI / 12) * 800), i * 2);
  const f = await fixture(t, (ws) => {
    send(ws, "response.created", { response: { id: "r1" } });
    send(ws, "response.output_audio.delta", { response_id: "r1", delta: oneSecond.toString("base64") });
    send(ws, "response.done", { response: { id: "r1", status: "completed" } });
  });
  const audio = readFileSync(await f.call({ speed: 3 }));
  assert.equal(f.frames[0].session.audio.output.speed, undefined);
  assert.equal(audio.readUInt32LE(24), 24000);
  assert.ok(audio.length > 13000 && audio.length < 19000);
});
