import { getStore } from "@netlify/blobs";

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
  const id = String(url.searchParams.get("id") || "").trim();
  if (!id || !/^u-[a-z0-9-]+$/i.test(id)) {
    return json(400, { error: "id must be an uploaded dataset id" });
  }

  const store = getStore("audit-datasets");
  const data = await store.get(`data:${id}`, { type: "json" });
  if (!data) {
    return json(404, { error: "No shared JSON for this id", id });
  }

  const meta = (await store.get(`meta:${id}`, { type: "json" })) || {
    id,
    count: Array.isArray(data) ? data.length : 0,
  };

  return json(200, { ok: true, meta, data });
};

export const config = {
  path: "/api/get-json",
};
