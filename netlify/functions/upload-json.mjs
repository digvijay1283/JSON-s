import { getStore } from "@netlify/blobs";

const SLOTS = new Set(["gemini", "meta", "old"]);
const MAX_BYTES = 6 * 1024 * 1024;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });
}

function isValidDataset(data) {
  if (!Array.isArray(data) || data.length === 0) return false;
  return data.every((row) => row && typeof row === "object" && row.questionId);
}

export default async (req) => {
  if (req.method === "OPTIONS") return json(204, {});
  if (req.method !== "POST") return json(405, { error: "Use POST" });

  let payload;
  try {
    payload = await req.json();
  } catch {
    return json(400, { error: "Body must be JSON" });
  }

  const slot = String(payload.slot || "").toLowerCase();
  if (!SLOTS.has(slot)) {
    return json(400, { error: "slot must be gemini, meta, or old" });
  }

  const data = payload.data;
  if (!isValidDataset(data)) {
    return json(400, { error: "data must be a non-empty array of questions with questionId" });
  }

  const raw = JSON.stringify(data);
  if (raw.length > MAX_BYTES) {
    return json(413, { error: "JSON too large (max ~6MB)" });
  }

  const store = getStore("audit-datasets");
  const meta = {
    slot,
    count: data.length,
    uploadedAt: new Date().toISOString(),
    filename: String(payload.filename || "").slice(0, 120),
  };

  await store.setJSON(slot, data);
  await store.setJSON(`${slot}:meta`, meta);

  return json(200, { ok: true, ...meta });
};

export const config = {
  path: "/api/upload-json",
};
