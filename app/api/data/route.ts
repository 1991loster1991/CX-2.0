import { neon } from "@neondatabase/serverless";

const allowedBuckets = new Set(["quotes", "typologies", "series", "supplierPrices", "supplierAttachments"]);

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  return neon(connectionString);
}

function isSameOriginRequest(request: Request) {
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  if (!host) return false;
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}

export async function GET(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "Origen no permitido." }, { status: 403 });
  }
  try {
    const sql = getSql();
    const rows = await sql`SELECT data FROM public.cx_taller_app_state WHERE workspace_id = 'principal' LIMIT 1`;
    return Response.json({ state: rows[0]?.data ?? {} }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudieron cargar los datos de Neon." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return Response.json({ error: "Origen no permitido." }, { status: 403 });
    }

    const payload: unknown = await request.json();
    if (!payload || typeof payload !== "object" || !("bucket" in payload) || !("items" in payload)) {
      return Response.json({ error: "La solicitud no tiene el formato esperado." }, { status: 400 });
    }
    const { bucket, items } = payload as { bucket: unknown; items: unknown };
    if (typeof bucket !== "string" || !allowedBuckets.has(bucket) || !Array.isArray(items)) {
      return Response.json({ error: "Colección de datos no válida." }, { status: 400 });
    }

    const sql = getSql();
    const serializedItems = JSON.stringify(items);
    await sql`
      INSERT INTO public.cx_taller_app_state AS current_state (workspace_id, data)
      VALUES ('principal', jsonb_build_object(${bucket}, ${serializedItems}::jsonb))
      ON CONFLICT (workspace_id) DO UPDATE
      SET data = jsonb_set(current_state.data, ARRAY[${bucket}]::text[], ${serializedItems}::jsonb, true),
          updated_at = now()
    `;
    return Response.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudieron guardar los datos en Neon." }, { status: 503 });
  }
}
