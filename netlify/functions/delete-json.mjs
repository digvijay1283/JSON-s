import { getStore } from "@netlify/blobs";

const INDEX_KEY = "uploads-index";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Id, X-Admin-Pass",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });
}

function checkAdmin(req) {
  const expectedId = process.env.ADMIN_ID || "";
  const expectedPass = process.env.ADMIN_PASS || "";
  if (!expectedId || !expectedPass) {
    return { ok: false, status: 500, error: "ADMIN_ID / ADMIN_PASS not set on Netlify" };
  }
  const id = req.headers.get("x-admin-id") || "";
  const pass = req.headers.get("x-admin-pass") || "";
  if (id !== expectedId || pass !== expectedPass) {
    return { ok: false, status: 401, error: "Invalid admin id or password" };
  }
  return { ok: true };
}

export default async (req) => {
  if (req.method === "OPTIONS") return json(204, {});
  if (req.method !== "POST") return json(405, { error: "Use POST" });

  const auth = checkAdmin(req);
  if (!auth.ok) return json(auth.status, { error: auth.error });

  let payload;
  try {
    payload = await req.json();
  } catch {
    return json(400, { error: "Body must be JSON" });
  }

  const id = String(payload.id || "").trim();
  if (!id || !/^u-[a-z0-9-]+$/i.test(id)) {
    return json(400, { error: "id must be an uploaded dataset id" });
  }

  const store = getStore("audit-datasets");
  const index = (await store.get(INDEX_KEY, { type: "json" })) || [];
  const next = Array.isArray(index) ? index.filter((item) => item?.id !== id) : [];

  await store.delete(`data:${id}`);
  await store.delete(`meta:${id}`);
  await store.setJSON(INDEX_KEY, next);

  return json(200, { ok: true, id, remaining: next.length });
};

export const config = {
  path: "/api/delete-json",
};
