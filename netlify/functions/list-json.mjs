import { getStore } from "@netlify/blobs";

const SLOTS = ["gemini", "meta", "old"];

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

  const store = getStore("audit-datasets");
  const slots = {};

  for (const slot of SLOTS) {
    const meta = await store.get(`${slot}:meta`, { type: "json" });
    if (meta) {
      slots[slot] = { shared: true, ...meta };
      continue;
    }
    const data = await store.get(slot, { type: "json" });
    if (Array.isArray(data)) {
      slots[slot] = { shared: true, slot, count: data.length };
    } else {
      slots[slot] = { shared: false, slot };
    }
  }

  return json(200, { ok: true, slots });
};

export const config = {
  path: "/api/list-json",
};
