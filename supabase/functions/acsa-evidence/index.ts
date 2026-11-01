import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { createHandler } from "./handler.ts";

const BUCKET = Deno.env.get("ACSA_BUCKET") || "acsa-quality-hub";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const handle = createHandler({
  projectId: Deno.env.get("FIREBASE_PROJECT_ID") || "recepciones-despachos",
  bucket: BUCKET,
  store: {
    async upload(path, body, contentType) {
      const { error } = await admin.storage.from(BUCKET).upload(path, body, { contentType, upsert: false, cacheControl: "private, max-age=0" });
      if (!error) return { ok: true };
      const exists = /exists|duplicate|409/i.test(`${(error as any).statusCode || ""} ${error.message}`);
      return { ok: false, exists, message: error.message };
    },
    async download(path) {
      const { data, error } = await admin.storage.from(BUCKET).download(path);
      if (data) return { ok: true, body: data };
      const status = /not.?found|404/i.test(`${(error as any)?.statusCode || ""} ${error?.message || ""}`) ? 404 : 502;
      return { ok: false, status, message: error?.message || "error" };
    },
  },
});

Deno.serve(handle);
