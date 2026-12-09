export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (request.method === "OPTIONS") {
      return corsResponse("", 204);
    }

    if (pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true });
    }

    if (pathname === "/api/counts" && request.method === "GET") {
      const result = await env.LIKES_DB.prepare(
        "SELECT excuse_id, like_count FROM excuse_likes"
      ).all();
      return json({
        counts: Object.fromEntries(
          result.results.map(row => [row.excuse_id, row.like_count])
        )
      });
    }

    if (pathname === "/api/like" && request.method === "POST") {
      const data = await readJson(request);
      if (!data) return json({ error: "Invalid JSON" }, 400);
      const excuseId = String(data.excuseId || "").trim();
      if (!excuseId || excuseId.length > 200) {
        return json({ error: "Invalid excuseId" }, 400);
      }
      await env.LIKES_DB.prepare(
        `INSERT INTO excuse_likes (excuse_id, like_count)
         VALUES (?, 1)
         ON CONFLICT(excuse_id)
         DO UPDATE SET like_count = like_count + 1`
      ).bind(excuseId).run();
      const result = await env.LIKES_DB.prepare(
        "SELECT like_count FROM excuse_likes WHERE excuse_id = ?"
      ).bind(excuseId).first();
      return json({ count: result.like_count });
    }

    // Public responses include only approved content and never expose timestamps.
    if (pathname === "/api/messages" && request.method === "GET") {
      const result = await env.LIKES_DB.prepare(
        `SELECT id, content
         FROM guestbook_messages
         WHERE visible = 1
         ORDER BY created_at DESC, id DESC
         LIMIT 100`
      ).all();
      return json({ messages: result.results });
    }

    if (pathname === "/api/messages" && request.method === "POST") {
      const data = await readJson(request);
      if (!data) return json({ error: "Invalid JSON" }, 400);
      const content = String(data.content || "").trim();
      if (!content) return json({ error: "留言不能为空" }, 400);
      if (content.length > 500) return json({ error: "留言不能超过 500 字" }, 400);
      await env.LIKES_DB.prepare(
        `INSERT INTO guestbook_messages (content, visible)
         VALUES (?, 0)`
      ).bind(content).run();
      return json({ success: true, message: "留言已提交，等待管理员审核" });
    }

    if (pathname === "/api/admin/login" && request.method === "POST") {
      const data = await readJson(request);
      if (!data) return json({ error: "Invalid JSON" }, 400);
      if (
        typeof env.ADMIN_ID !== "string" ||
        typeof env.ADMIN_PASSWORD !== "string" ||
        data.id !== env.ADMIN_ID ||
        data.password !== env.ADMIN_PASSWORD
      ) {
        return json({ error: "登录信息错误" }, 401);
      }
      const timestamp = Date.now();
      const token = await createAdminToken(env.ADMIN_PASSWORD, timestamp);
      return json({ token, expiresAt: timestamp + 2 * 60 * 60 * 1000 });
    }

    // Only the authenticated admin endpoint returns message timestamps.
    if (pathname === "/api/admin/messages" && request.method === "GET") {
      const authError = await requireAdmin(request, env);
      if (authError) return authError;
      const result = await env.LIKES_DB.prepare(
        `SELECT id, content, visible, created_at
         FROM guestbook_messages
         ORDER BY created_at DESC, id DESC
         LIMIT 500`
      ).all();
      return json({ messages: result.results });
    }

    if (pathname === "/api/admin/messages/visible" && request.method === "POST") {
      const authError = await requireAdmin(request, env);
      if (authError) return authError;
      const data = await readJson(request);
      if (!data) return json({ error: "Invalid JSON" }, 400);
      const id = Number(data.id);
      if (!Number.isInteger(id) || id < 1) {
        return json({ error: "无效的留言编号" }, 400);
      }
      if (typeof data.visible !== "boolean") {
        return json({ error: "visible 必须是 true 或 false" }, 400);
      }
      const result = await env.LIKES_DB.prepare(
        "UPDATE guestbook_messages SET visible = ? WHERE id = ?"
      ).bind(data.visible ? 1 : 0, id).run();
      if (!result.meta?.changes) return json({ error: "留言不存在" }, 404);
      return json({ success: true });
    }

    // Permanent deletion is available only to a currently authenticated admin.
    const deleteMatch = pathname.match(/^\/api\/admin\/messages\/(\d+)$/);
    if (deleteMatch && request.method === "DELETE") {
      const authError = await requireAdmin(request, env);
      if (authError) return authError;
      const id = Number(deleteMatch[1]);
      if (!Number.isSafeInteger(id) || id < 1) {
        return json({ error: "无效的留言编号" }, 400);
      }
      const result = await env.LIKES_DB.prepare(
        "DELETE FROM guestbook_messages WHERE id = ?"
      ).bind(id).run();
      if (!result.meta?.changes) return json({ error: "留言不存在" }, 404);
      return json({ success: true, deletedId: id });
    }

    return json({ error: "Not found" }, 404);
  }
};

function json(data, status = 200) {
  return corsResponse(JSON.stringify(data), status, "application/json");
}

function corsResponse(body, status = 200, contentType = "text/plain") {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS"
    }
  });
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

async function createAdminToken(secret, timestamp) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC", key,
    new TextEncoder().encode(`guestbook-admin:${timestamp}`)
  );
  const signatureHex = Array.from(new Uint8Array(signature))
    .map(byte => byte.toString(16).padStart(2, "0")).join("");
  return `${timestamp}.${signatureHex}`;
}

async function requireAdmin(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const [timestampText, receivedSignature, extra] = token.split(".");
  if (!timestampText || !receivedSignature || extra !== undefined) {
    return json({ error: "未登录或登录已失效" }, 401);
  }
  const timestamp = Number(timestampText);
  const now = Date.now();
  const tokenLifetime = 2 * 60 * 60 * 1000;
  if (
    !Number.isSafeInteger(timestamp) || timestamp > now + 30_000 ||
    now - timestamp > tokenLifetime
  ) {
    return json({ error: "未登录或登录已失效" }, 401);
  }
  if (typeof env.ADMIN_PASSWORD !== "string") {
    return json({ error: "管理员配置缺失" }, 500);
  }
  const expectedToken = await createAdminToken(env.ADMIN_PASSWORD, timestamp);
  if (token !== expectedToken) return json({ error: "未登录或登录已失效" }, 401);
  return null;
}
