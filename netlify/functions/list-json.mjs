import { getStore } from "@netlify/blobs";

const INDEX_KEY = "uploads-index";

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
  const uploads = (await store.get(INDEX_KEY, { type: "json" })) || [];

  return json(200, {
    ok: true,
    uploads: Array.isArray(uploads) ? uploads : [],
  });
};

export const config = {
  path: "/api/list-json",
};
