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

export default async (req) => {
  if (req.method === "OPTIONS") return json(204, {});
  if (req.method !== "POST") return json(405, { error: "Use POST" });

  const expectedId = process.env.ADMIN_ID || "";
  const expectedPass = process.env.ADMIN_PASS || "";
  if (!expectedId || !expectedPass) {
    return json(500, { error: "ADMIN_ID / ADMIN_PASS not set on Netlify" });
  }

  let payload;
  try {
    payload = await req.json();
  } catch {
    return json(400, { error: "Body must be JSON" });
  }

  const id = String(payload.id || "");
  const pass = String(payload.pass || "");
  if (id !== expectedId || pass !== expectedPass) {
    return json(401, { error: "Invalid admin id or password" });
  }

  return json(200, { ok: true });
};

export const config = {
  path: "/api/admin-login",
};
