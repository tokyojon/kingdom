
// Use this code for your Supabase Edge Function at /functions/v1/signin

// Fix: Declare Deno to resolve "Cannot find name 'Deno'" errors in the frontend project environment
declare const Deno: any;

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // For credentialed requests, you should ideally replace '*' with the actual request origin.
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Credentials": "true",
};

Deno.serve(async (req: Request) => {
  // 1. Handle CORS Preflight
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("Origin") || "*";
    return new Response("ok", { 
      headers: { 
        ...corsHeaders, 
        "Access-Control-Allow-Origin": origin 
      } 
    });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { 
        status: 405, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    const { email, password } = await req.json();

    // Call Supabase Auth
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SERVICE_ROLE_KEY!,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    const origin = req.headers.get("Origin") || "*";

    if (!res.ok) {
      return new Response(JSON.stringify({ message: data.error_description || data.error || "Login failed" }), {
        status: res.status,
        headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin, "Content-Type": "application/json" },
      });
    }

    // Set HttpOnly Cookies (optional: secure in production, lax in localhost)
    const headers = new Headers({ 
      ...corsHeaders, 
      "Access-Control-Allow-Origin": origin, 
      "Content-Type": "application/json" 
    });
    const isLocal = origin?.startsWith("http://localhost") || origin?.startsWith("http://127.0.0.1");
    const cookieFlags = isLocal ? "; Path=/; HttpOnly; SameSite=Lax" : "; Path=/; HttpOnly; Secure; SameSite=None";
    headers.append("Set-Cookie", `sb-access-token=${data.access_token}${cookieFlags}; Max-Age=${data.expires_in}`);
    headers.append("Set-Cookie", `sb-refresh-token=${data.refresh_token}${cookieFlags}; Max-Age=1209600`);

    return new Response(JSON.stringify({ user: data.user, access_token: data.access_token, refresh_token: data.refresh_token, expires_in: data.expires_in, token_type: data.token_type || "bearer", message: "Logged in" }), {
      status: 200,
      headers,
    });
  } catch (err: any) {
    // Fix: Explicitly type err as any to safely access message property
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
