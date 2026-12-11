import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Heart, Loader2, Repeat2, UserPlus } from "lucide-react";
import { site } from "../config/site";
import { useApp } from "../lib/app-state";
import { cn } from "../lib/format";
import { shortAddress } from "../lib/wallet";

const T = site.tasks;
const handle = T.xHandle.replace(/^@/, "");
const tweetId = T.tweetUrl.match(/status(?:es)?\/(\d+)/)?.[1] ?? "";
const ready = !!handle && !!tweetId;

const TASKS = [
  { id: "follow", label: `Follow @${handle || "…"}`, icon: UserPlus, url: `https://x.com/intent/follow?screen_name=${handle}` },
  { id: "like", label: "Like the post", icon: Heart, url: `https://x.com/intent/like?tweet_id=${tweetId}` },
  { id: "retweet", label: "Retweet the post", icon: Repeat2, url: `https://x.com/intent/retweet?tweet_id=${tweetId}` },
] as const;

const STORE = `tud-tasks-${tweetId}`;
const load = (): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "{}");
  } catch {
    return {};
  }
};

export function Tasks() {
  const { user } = useApp();
  const [done, setDone] = useState<Record<string, boolean>>(load);
  const [x, setX] = useState("");
  const [wallet, setWallet] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(done));
    } catch {
      /* private mode: progress just isn't kept */
    }
  }, [done]);

  // Connected wallet fills the box; anyone can also paste an address by hand
  useEffect(() => {
    if (user) setWallet(user.address);
  }, [user?.address]);

  const addr = wallet.trim();
  const validAddr = /^0x[0-9a-fA-F]{40}$/.test(addr);

  // Already sent for this wallet?
  useEffect(() => {
    setSent(false);
    if (!validAddr || !ready) return;
    let off = false;
    fetch(`/api/tasks?address=${addr}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !off && d?.submitted && setSent(true))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [addr, validAddr]);

  const allDone = TASKS.every((t) => done[t.id]);
  const cleanX = x.trim().replace(/^@/, "");

  const open = (t: (typeof TASKS)[number]) => {
    window.open(t.url, "_blank", "noopener,noreferrer");
    // X has no free way to confirm the action, so the task counts once it's opened; the team checks entries by hand
    setTimeout(() => setDone((d) => ({ ...d, [t.id]: true })), 1500);
  };

  const submit = async () => {
    setErr("");
    if (!validAddr) return setErr("Enter a valid wallet address (0x… , 42 characters).");
    if (!/^[A-Za-z0-9_]{1,15}$/.test(cleanX)) return setErr("Enter your X username (letters, numbers and _ only).");
    setBusy(true);
    try {
      const r = await fetch("/api/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: addr, x: cleanX }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Couldn't send. Try again.");
      setSent(true);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="tasks" className="scroll-mt-28 border-t border-line py-14">
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_420px] md:items-start">
        <div>
          <h2 className="text-[32px] font-bold tracking-[-0.04em] sm:text-[40px]">{T.title}</h2>
          <p className="mt-2 max-w-xl text-muted">{T.note}</p>
          {ready && (
            <a href={T.tweetUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-fg">
              View the post on X <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </div>

        <div className="rounded-3xl border border-line-strong bg-panel p-5 sm:p-6">
          {!ready ? (
            <p className="text-[14px] text-muted">{T.soon}</p>
          ) : (
            <>
              <ol className="space-y-2">
                {TASKS.map((t, i) => {
                  const ok = !!done[t.id];
                  const Icon = t.icon;
                  return (
                    <li key={t.id}>
                      <button
                        onClick={() => open(t)}
                        className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors", ok ? "border-up/50 bg-up/10" : "border-line bg-canvas/50 hover:bg-raised")}
                      >
                        <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", ok ? "bg-up text-canvas" : "bg-raised text-muted")}>
                          {ok ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-medium">{t.label}</span>
                          <span className="block text-[12px] text-subtle">{ok ? "Done" : `Task ${i + 1} · opens X`}</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted" />
                      </button>
                    </li>
                  );
                })}
              </ol>

              {sent ? (
                <p className="mt-4 rounded-xl bg-up/10 px-3 py-2.5 text-[13px] text-up">
                  {validAddr && <b className="tnum">{shortAddress(addr)} · </b>}
                  {T.sent}
                </p>
              ) : (
                <>
                  <label htmlFor="wl-wallet" className="mt-4 block text-[13px] text-muted">
                    Your wallet address (EVM, used on Elysium)
                  </label>
                  <input
                    id="wl-wallet"
                    value={wallet}
                    onChange={(e) => setWallet(e.target.value)}
                    placeholder="0x…"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={42}
                    className={cn("tnum mt-1.5 h-12 w-full rounded-xl border bg-canvas/50 px-3 text-[15px] outline-none focus:border-up/60", addr && !validAddr ? "border-down/60" : "border-line")}
                  />
                  <label htmlFor="x-user" className="mt-3 block text-[13px] text-muted">
                    Your X username
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-line bg-canvas/50 px-3 focus-within:border-up/60">
                    <span className="text-muted">@</span>
                    <input
                      id="x-user"
                      value={x}
                      onChange={(e) => setX(e.target.value)}
                      placeholder="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={16}
                      className="h-12 min-w-0 flex-1 bg-transparent px-1 text-[16px] outline-none"
                    />
                  </div>
                  <button
                    onClick={submit}
                    disabled={busy || !allDone || !cleanX || !validAddr}
                    className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-up text-[16px] font-semibold text-canvas transition-colors hover:bg-[#ffe27a] disabled:bg-raised disabled:text-muted"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {!allDone ? "Finish the 3 tasks first" : !validAddr ? "Enter your wallet" : !cleanX ? "Enter your X username" : "Submit wallet"}
                  </button>
                  {err && <p className="mt-3 rounded-xl bg-down/10 px-3 py-2.5 text-[13px] text-down">{err}</p>}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
