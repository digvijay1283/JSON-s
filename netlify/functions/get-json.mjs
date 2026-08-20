import { getStore } from "@netlify/blobs";

const SLOTS = new Set(["gemini", "meta", "old"]);

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
    },
  });
}

export default async (req) => {
  if (req.method === "OPTIONS") return json(204, {});
  if (req.method !== "GET") return json(405, { error: "Use GET" });

  const url = new URL(req.url);
  const slot = String(url.searchParams.get("slot") || "").toLowerCase();
  if (!SLOTS.has(slot)) {
    return json(400, { error: "slot must be gemini, meta, or old" });
  }

  const store = getStore("audit-datasets");
  const data = await store.get(slot, { type: "json" });
  if (!data) {
    return json(404, { error: "No shared JSON for this slot yet", slot });
  }

  const meta = (await store.get(`${slot}:meta`, { type: "json" })) || {
    slot,
    count: Array.isArray(data) ? data.length : 0,
  };

  return json(200, { ok: true, meta, data });
};

export const config = {
  path: "/api/get-json",
};
