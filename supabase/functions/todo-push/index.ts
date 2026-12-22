import webpush from "npm:web-push@3.6.7";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const rest = (p: string, init: RequestInit = {}) => fetch(`${URL_}/rest/v1/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });

function berlin() {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date())) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const toMin = (t: string) => { const [h, m] = (t || "07:00").split(":").map(Number); return h * 60 + (m || 0); };
const RANK: Record<string, number> = { P1: 0, P2: 1, P3: 2, idea: 3 };

// Erinnerung vor Fälligkeit: task.rem = [1..4] Tage vorher
export function reminder(tasks: any[], date: string) {
  const list = tasks
    .map((t) => ({ t, n: t.due ? Math.round((Date.parse(t.due) - Date.parse(date)) / 864e5) : 0 }))
    .filter(({ t, n }) => n > 0 && Array.isArray(t.rem) && t.rem.includes(n))
    .sort((a, b) => a.n - b.n);
  if (!list.length) return null;
  const when = (n: number) => n === 1 ? "morgen" : `in ${n} Tagen`;
  const day = (s: string) => `${s.slice(8, 10)}.${s.slice(5, 7)}.`;
  const title = list.length === 1 ? `Fällig ${when(list[0].n)}` : `Bald fällig (${list.length})`;
  const l = list.slice(0, 4).map(({ t, n }) => `• ${t.title} · ${list.length === 1 ? "" : when(n) + ", "}${day(t.due)}`);
  if (list.length > 4) l.push(`+ ${list.length - 4} weitere`);
  return { title, body: l.join("\n"), tag: "reminder" };
}

// Wiederholungen, die noch nicht dran sind, zählen nicht mit. Gleiche Regel wie lead()/hid() in index.html.
export function hid(t: any, date: string) {
  if (!t.rep || !t.due) return false;
  const lead = (t.rem || []).length ? Math.max(...t.rem) : t.rep.t === "d" || (t.rep.t === "w" && (t.rep.days || []).length > 1) ? 0 : 3;
  return Math.round((Date.parse(t.due) - Date.parse(date)) / 864e5) > lead;
}

async function main(req: Request) {
  const cfgR = await rest("todo_cfg?select=k,v");
  const cfg: Record<string, string> = {};
  for (const r of await cfgR.json()) cfg[r.k] = r.v;
  if (req.headers.get("x-cron-secret") !== cfg.cron_secret) return new Response("no", { status: 401 });
  webpush.setVapidDetails("https://denizeker36.github.io/2do-app/", cfg.vapid_pub, cfg.vapid_priv);
  const now = berlin();
  const subs = await (await rest("todo_push?select=*")).json();
  const cache: Record<string, any> = {};
  const load = async (owner: string) => {
    if (cache[owner]) return cache[owner];
    const rows = await (await rest(`todo_docs?select=coll,id,data&owner=eq.${owner}&coll=in.(tasks,meta)`)).json();
    const tasks: any[] = [], meta: Record<string, any> = {};
    for (const r of rows) {
      if (!r.data || r.data._del) continue;
      if (r.coll === "tasks") tasks.push({ id: r.id, ...r.data }); else meta[r.id] = r.data;
    }
    return (cache[owner] = { tasks: tasks.filter((t) => t.status !== "done" && !hid(t, now.date)), meta });
  };
  let sent = 0;
  for (const s of subs) {
    const due = (on: boolean, t: string, last: string | null) => on && last !== now.date && now.min >= toMin(t) && now.min - toMin(t) <= 180;
    const doDaily = due(s.daily_on, s.daily_t, s.last_daily);
    const doDl = due(s.dl_on, s.dl_t, s.last_dl);
    if (!doDaily && !doDl) continue;
    const { tasks, meta } = await load(s.owner);
    const msgs: { title: string; body: string; tag: string }[] = [];
    const patch: Record<string, string> = {};
    const dueNow = tasks.filter((t) => t.due && t.due <= now.date);
    if (doDaily) {
      patch.last_daily = now.date;
      const plan = meta.plan;
      let top: any[] = [];
      if (plan && plan.date === now.date) top = (plan.focus || []).map((id: string) => tasks.find((t) => t.id === id)).filter(Boolean);
      if (!top.length) top = [...tasks].filter((t) => t.prio !== "idea").sort((a, b) => (a.due && a.due <= now.date ? 0 : 1) - (b.due && b.due <= now.date ? 0 : 1) || (RANK[a.prio] ?? 3) - (RANK[b.prio] ?? 3) || String(a.due || "9999").localeCompare(String(b.due || "9999")));
      top = top.slice(0, 3);
      const wichtig = tasks.filter((t) => t.prio === "P1" || (t.due && t.due <= now.date)).length;
      const lines = top.map((t) => "• " + t.title);
      lines.push(`${tasks.length} offen · ${wichtig} wichtig oder heute fällig`);
      msgs.push({ title: "Dein Tagesplan", body: tasks.length ? lines.join("\n") : "Nichts offen. Leg neue Aufgaben an.", tag: "daily" });
    }
    if (doDl) {
      patch.last_dl = now.date;
      const today = dueNow.filter((t) => t.due === now.date), over = dueNow.length - today.length;
      if (dueNow.length) {
        const l = today.slice(0, 4).map((t) => "• " + t.title);
        if (today.length > 4) l.push(`+ ${today.length - 4} weitere`);
        if (over) l.push(`${over} überfällig`);
        msgs.push({ title: today.length ? `Deadline heute (${today.length})` : `${over} überfällig`, body: l.join("\n") || `${over} Aufgaben überfällig`, tag: "deadline" });
      }
      const rem = reminder(tasks, now.date);
      if (rem) msgs.push(rem);
    }
    let gone = false;
    for (const m of msgs) {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({ ...m, url: "./" }), { TTL: 3600 });
        sent++;
      } catch (e: any) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) gone = true;
      }
    }
    if (gone) await rest(`todo_push?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: "DELETE" });
    else await rest(`todo_push?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: "PATCH", body: JSON.stringify(patch) });
  }
  return new Response(JSON.stringify({ ok: true, sent }), { headers: { "Content-Type": "application/json" } });
}

Deno.serve((req) => main(req).catch((e) => new Response(String(e), { status: 500 })));
