/**
 * Whitelist tasks: stores who finished the X tasks (follow, like, retweet).
 *
 * POST /api/tasks            { address, x }        → save an entry (one per wallet, re-sending updates the X username)
 * GET  /api/tasks?address=0x…                      → { submitted: boolean }
 * GET  /api/tasks?key=ADMIN                         → { entries: [{ address, x, at }] }  (owner only)
 *
 * Storage: Upstash Redis over REST (Vercel → Storage → Upstash for Redis sets KV_REST_API_URL / KV_REST_API_TOKEN).
 * Owner key: TASKS_ADMIN_KEY (any long random string), typed into /deploy.html to load the list.
 *
 * Tasks are checked by the owner (X username is saved with each wallet), not by the X API.
 */

declare const process: { env: Record<string, string | undefined> };

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const ADMIN = process.env.TASKS_ADMIN_KEY || "";
const KEY = "tud:tasks";

const isAddr = (a: unknown): a is string => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
const cleanX = (x: unknown) => (typeof x === "string" ? x.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "").replace(/[/?#].*$/, "") : "");

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function redis(cmd: (string | number)[]) {
  const r = await fetch(URL_, { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error(`storage ${r.status}`);
  return ((await r.json()) as { result: unknown }).result;
}

export async function GET(req: Request) {
  if (!URL_ || !TOKEN) return json({ error: "Task storage isn't set up yet." }, 503);
  const q = new URL(req.url).searchParams;
  const key = q.get("key");
  if (key) {
    if (!ADMIN || key !== ADMIN) return json({ error: "Wrong admin key." }, 401);
    const flat = ((await redis(["HGETALL", KEY])) as string[]) || [];
    const entries = [];
    for (let i = 0; i < flat.length; i += 2) {
      try {
        entries.push({ address: flat[i], ...JSON.parse(flat[i + 1]) });
      } catch {
        entries.push({ address: flat[i], x: "", at: 0 });
      }
    }
    entries.sort((a, b) => (a.at || 0) - (b.at || 0));
    return json({ entries });
  }
  const address = q.get("address");
  if (!isAddr(address)) return json({ error: "Invalid address." }, 400);
  return json({ submitted: !!(await redis(["HEXISTS", KEY, address.toLowerCase()])) });
}

export async function POST(req: Request) {
  if (!URL_ || !TOKEN) return json({ error: "Task storage isn't set up yet." }, 503);
  let body: { address?: unknown; x?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const x = cleanX(body.x);
  if (!isAddr(body.address)) return json({ error: "Connect a valid wallet." }, 400);
  if (!/^[A-Za-z0-9_]{1,15}$/.test(x)) return json({ error: "Enter your X username (letters, numbers, _)." }, 400);
  if (((await redis(["HLEN", KEY])) as number) > 20000) return json({ error: "Entries are closed." }, 429);
  await redis(["HSET", KEY, body.address.toLowerCase(), JSON.stringify({ x, at: Date.now() })]);
  return json({ ok: true });
}
