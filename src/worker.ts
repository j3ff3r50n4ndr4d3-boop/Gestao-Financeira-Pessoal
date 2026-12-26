import { neon } from "@neondatabase/serverless";

interface Env {
  ASSETS: Fetcher;
  DATABASE_URL: string;
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
}

type FinanceData = {
  accounts?: unknown[];
  transactions?: unknown[];
  cards?: unknown[];
  debts?: unknown[];
  goals?: unknown[];
};

const emptyData = {
  accounts: [],
  transactions: [],
  cards: [],
  debts: [],
  goals: []
};

async function getUserId(request: Request, env: Env): Promise<string | null> {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;

  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`
    }
  });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string };
  return user.id ?? null;
}

async function api(request: Request, env: Env): Promise<Response> {
  if (new URL(request.url).pathname === "/api/health") {
    return Response.json({ ok: true, app: "Meu Financeiro Pessoal", version: "3.0.0" });
  }

  if (!env.DATABASE_URL || !env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    return Response.json({ error: "Servidor ainda não configurado." }, { status: 503 });
  }

  const userId = await getUserId(request, env);
  if (!userId) return Response.json({ error: "Não autenticado." }, { status: 401 });

  if (request.method !== "GET" && request.method !== "PUT") {
    return new Response("Método não permitido", {
      status: 405,
      headers: { Allow: "GET, PUT" }
    });
  }

  try {
    const sql = neon(env.DATABASE_URL);

    if (request.method === "GET") {
      const rows = await sql`
        SELECT data, updated_at
        FROM public.personal_finance_data
        WHERE user_id = ${userId}
        LIMIT 1
      `;
      return Response.json({
        data: rows[0]?.data ?? emptyData,
        updatedAt: rows[0]?.updated_at ?? null
      });
    }

    const body = await request.json() as FinanceData;
    const keys = ["accounts", "transactions", "cards", "debts", "goals"] as const;
    for (const key of keys) {
      if (body[key] !== undefined && !Array.isArray(body[key])) {
        return Response.json({ error: `Campo inválido: ${key}` }, { status: 400 });
      }
    }
    const data = Object.fromEntries(keys.map(key => [key, body[key] ?? []]));
    const rows = await sql`
      INSERT INTO public.personal_finance_data (user_id, data, updated_at)
      VALUES (${userId}, ${JSON.stringify(data)}::jsonb, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      RETURNING updated_at
    `;
    return Response.json({ ok: true, updatedAt: rows[0]?.updated_at });
  } catch {
    return Response.json({ error: "Falha ao acessar os dados financeiros." }, { status: 500 });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return api(request, env);
    return env.ASSETS.fetch(request);
  }
};
