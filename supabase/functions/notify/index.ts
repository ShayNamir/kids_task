/**
 * Expo push sender for kids-chores.
 * Invoked by DB triggers via pg_net (service role) or manually for testing.
 *
 * Body: { tokens: string[], title: string, body: string, data?: Record<string, unknown> }
 * Optional secret: EXPO_ACCESS_TOKEN for Expo push API.
 */
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

type NotifyBody = {
  tokens?: string[];
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
};

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method_not_allowed' }), {
      status: 405,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }

  let payload: NotifyBody;
  try {
    payload = (await req.json()) as NotifyBody;
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_json' }), {
      status: 400,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }

  const tokens = (payload.tokens ?? []).filter((token) => typeof token === 'string' && token.length > 0);
  const title = payload.title?.trim() ?? '';
  const body = payload.body?.trim() ?? '';

  if (tokens.length === 0 || !title || !body) {
    return new Response(JSON.stringify({ error: 'tokens_title_body_required' }), {
      status: 400,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }

  const messages = tokens.map((to) => ({
    to,
    sound: 'default' as const,
    title,
    body,
    data: payload.data ?? {},
  }));

  const expoHeaders: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Encoding': 'gzip, deflate',
    'Content-Type': 'application/json',
  };
  const expoToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (expoToken) {
    expoHeaders.Authorization = `Bearer ${expoToken}`;
  }

  const expoRes = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: expoHeaders,
    body: JSON.stringify(messages),
  });

  const result = await expoRes.json().catch(() => ({ ok: expoRes.ok }));

  return new Response(JSON.stringify({ ok: expoRes.ok, result }), {
    status: expoRes.ok ? 200 : 502,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
});
