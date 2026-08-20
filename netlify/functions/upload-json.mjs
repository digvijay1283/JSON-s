import { getStore } from "@netlify/blobs";

const MAX_BYTES = 6 * 1024 * 1024;
const INDEX_KEY = "uploads-index";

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

function slugify(name) {
  return String(name || "upload")
    .replace(/\.json$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "upload";
}

function makeId(filename) {
  return `u-${slugify(filename)}-${Date.now().toString(36)}`;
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

  const data = payload.data;
  if (!isValidDataset(data)) {
    return json(400, { error: "data must be a non-empty array of questions with questionId" });
  }

  const raw = JSON.stringify(data);
  if (raw.length > MAX_BYTES) {
    return json(413, { error: "JSON too large (max ~6MB)" });
  }

  const filename = String(payload.filename || "upload.json").slice(0, 120);
  const label = String(payload.label || filename.replace(/\.json$/i, "") || "Upload").slice(0, 60);
  const id = makeId(filename);
  const brand = /meta/i.test(label + filename)
    ? "Meta"
    : /gemini|old/i.test(label + filename)
      ? "Gemini"
      : "Upload";

  const meta = {
    id,
    label,
    brand,
    filename,
    count: data.length,
    uploadedAt: new Date().toISOString(),
  };

  const store = getStore("audit-datasets");
  const index = (await store.get(INDEX_KEY, { type: "json" })) || [];
  index.unshift(meta);

  await store.setJSON(`data:${id}`, data);
  await store.setJSON(`meta:${id}`, meta);
  await store.setJSON(INDEX_KEY, index.slice(0, 100));

  return json(200, { ok: true, meta });
};

export const config = {
  path: "/api/upload-json",
};
