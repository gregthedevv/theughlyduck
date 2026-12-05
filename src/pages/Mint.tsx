import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, ChevronDown, Loader2, Minus, Plus } from "lucide-react";
import { site } from "../config/site";
import { useApp } from "../lib/app-state";
import { ELYSIUM, switchToElysium } from "../lib/elysium";
import { cn } from "../lib/format";
import { explorerContract, explorerToken, explorerTx, formatHype, isDeployed, mint, readState, type MintState } from "../lib/nft";
import { logoMark } from "../components/ui/icons";

const C = site.collection;

function MintCard() {
  const { user, openWallet } = useApp();
  const [st, setSt] = useState<MintState | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; hash?: string; ids?: number[] } | null>(null);
  const [loadErr, setLoadErr] = useState(false);

  const load = useCallback(async () => {
    if (!isDeployed) return;
    try {
      setSt(await readState(user?.address));
      setLoadErr(false);
    } catch {
      setLoadErr(true);
    }
  }, [user?.address]);

  useEffect(() => {
    void load();
    if (!isDeployed) return;
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, [load]);

  const supply = st?.maxSupply ?? C.supply;
  const minted = st?.minted ?? 0;
  const left = supply - minted;
  const soldOut = !!st && left <= 0;
  const perWallet = st?.maxPerWallet ?? C.maxPerWallet;
  const allowance = Math.max(0, Math.min(perWallet - (st?.mintedByUser ?? 0), left));
  const maxQty = Math.max(1, user && st ? allowance : perWallet);
  const priceLabel = st ? formatHype(st.price) : C.priceHype;
  const total = st ? formatHype(st.price * BigInt(qty)) : (Number(C.priceHype) * qty).toFixed(2).replace(/\.?0+$/, "");
  const wrongNetwork = !!user && user.chainId !== ELYSIUM.chainId;

  useEffect(() => setQty((q) => Math.min(Math.max(1, q), maxQty)), [maxQty]);

  const doMint = async () => {
    if (!user?.provider || !st) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await mint(user.provider, user.address, qty, st.price, (hash) => setMsg({ ok: true, text: "Minting… waiting for Elysium to confirm.", hash }));
      setMsg({ ok: true, text: `Minted ${res.ids.length === 1 ? "duck" : "ducks"} ${res.ids.map((i) => `#${i}`).join(", ")}. Welcome to the pond.`, hash: res.hash, ids: res.ids });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
      void load();
    }
  };

  let action: { label: string; onClick?: () => void; disabled?: boolean };
  if (!isDeployed) action = { label: site.mint.soon, disabled: true };
  else if (soldOut) action = { label: site.mint.soldOut, disabled: true };
  else if (st && !st.open) action = { label: site.mint.closed, disabled: true };
  else if (!user) action = { label: site.mint.connect, onClick: openWallet };
  else if (wrongNetwork) action = { label: site.mint.switch, onClick: () => user.provider && void switchToElysium(user.provider).catch(() => {}) };
  else if (allowance <= 0) action = { label: "Wallet limit reached", disabled: true };
  else action = { label: site.mint.cta(qty), onClick: doMint, disabled: busy || !st };

  return (
    <section id="mint" aria-label="Mint" className="scroll-mt-28 rounded-3xl border border-line-strong bg-panel p-5 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)] sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-semibold tracking-[-0.02em]">Mint</h2>
        <span className={cn("tnum rounded-full px-2.5 py-1 text-[12px]", isDeployed && st?.open && !soldOut ? "bg-up/15 text-up" : "bg-raised text-muted")}>
          {!isDeployed ? "Soon" : soldOut ? "Sold out" : st?.open ? "Live" : st ? "Closed" : "…"}
        </span>
      </div>

      <div className="mt-5">
        <div className="tnum flex items-end justify-between text-[13px] text-muted">
          <span>Minted</span>
          <span>
            <span className="text-[22px] text-fg">{minted}</span> / {supply}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuemin={0} aria-valuemax={supply} aria-valuenow={minted}>
          <div className="h-full rounded-full bg-up transition-[width] duration-700" style={{ width: `${Math.min(100, (minted / supply) * 100)}%` }} />
        </div>
      </div>

      <dl className="tnum mt-5 grid grid-cols-2 gap-3 text-[13px]">
        <div className="rounded-xl border border-line bg-canvas/50 p-3">
          <dt className="text-subtle">Price</dt>
          <dd className="mt-1 text-[17px]">{priceLabel} HYPE</dd>
        </div>
        <div className="rounded-xl border border-line bg-canvas/50 p-3">
          <dt className="text-subtle">Per wallet</dt>
          <dd className="mt-1 text-[17px]">
            {user && st?.mintedByUser != null ? `${st.mintedByUser} / ${perWallet}` : `Max ${perWallet}`}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between rounded-xl border border-line bg-canvas/50 p-2">
        <button aria-label="Fewer" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="grid h-11 w-11 place-items-center rounded-lg text-fg hover:bg-raised disabled:opacity-30">
          <Minus className="h-4 w-4" />
        </button>
        <div className="text-center">
          <div className="tnum text-[24px] font-semibold">{qty}</div>
          <div className="tnum text-[12px] text-subtle">{total} HYPE</div>
        </div>
        <button aria-label="More" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} className="grid h-11 w-11 place-items-center rounded-lg text-fg hover:bg-raised disabled:opacity-30">
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <button
        onClick={action.onClick}
        disabled={action.disabled}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-up text-[16px] font-semibold text-canvas transition-colors hover:bg-[#ffe27a] disabled:bg-raised disabled:text-muted"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {action.label}
      </button>

      <p className="mt-3 text-center text-[12px] text-subtle">{isDeployed ? site.mint.gasNote : site.mint.soonNote}</p>
      {loadErr && <p className="mt-2 text-center text-[12px] text-warn">Couldn't reach Elysium. Retrying…</p>}

      {msg && (
        <div className={cn("mt-4 rounded-xl px-3 py-2.5 text-[13px]", msg.ok ? "bg-up/10 text-up" : "bg-down/10 text-down")}>
          <p>{msg.text}</p>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {msg.hash && (
              <a href={explorerTx(msg.hash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                Transaction <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            {msg.ids?.slice(0, 5).map((id) => (
              <a key={id} href={explorerToken(id)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                #{id} <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function MysteryCard({ n }: { n: number }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-raised">
      <div className="absolute inset-0 grid place-items-center">
        <img src={logoMark} alt="" className="h-1/3 w-1/3 opacity-20 grayscale" draggable={false} />
      </div>
      <span className="tnum absolute bottom-2 left-2 rounded-full bg-canvas/70 px-2 py-0.5 text-[11px] text-muted">#{n}</span>
      <span className="absolute right-2 top-2 rounded-full bg-canvas/70 px-2 py-0.5 text-[11px] text-muted">?</span>
    </div>
  );
}

export function MintPage() {
  const G = site.gallery;
  const facts = [
    { k: "Supply", v: String(C.supply) },
    { k: "Price", v: `${C.priceHype} HYPE` },
    { k: "Per wallet", v: String(C.maxPerWallet) },
    { k: "Network", v: C.network },
    { k: "Standard", v: C.standard },
    { k: "Symbol", v: C.symbol },
  ];

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
      {/* Hero + mint */}
      <section className="grid items-center gap-10 pb-12 pt-10 md:grid-cols-[minmax(0,1fr)_420px] md:pt-16">
        <div>
          <span className="tnum inline-flex items-center gap-2 rounded-full border border-line-strong bg-panel px-3 py-1.5 text-[12px] uppercase tracking-[0.14em] text-muted">
            <span className="h-2 w-2 rounded-full bg-up" />
            {site.hero.kicker}
          </span>
          <h1 className="mt-5 text-[52px] font-bold leading-[0.95] tracking-[-0.05em] sm:text-[80px]">{site.hero.title}</h1>
          <p className="mt-5 max-w-[34rem] text-pretty text-[17px] leading-relaxed text-muted sm:text-[19px]">{site.hero.lede}</p>
          <div className="mt-8 grid max-w-[34rem] grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <MysteryCard key={i} n={i + 1} />
            ))}
          </div>
        </div>
        <MintCard />
      </section>

      {/* Collection */}
      <section id="collection" className="scroll-mt-28 border-t border-line py-14">
        <h2 className="text-[32px] font-bold tracking-[-0.04em] sm:text-[40px]">{G.title}</h2>
        <p className="mt-2 max-w-xl text-muted">{G.note}</p>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {G.previews.length
            ? G.previews.map((src, i) => <img key={src} src={src} alt={`Duck preview ${i + 1}`} className="aspect-square w-full rounded-2xl border border-line object-cover" loading="lazy" />)
            : [4, 5, 6, 7, 8, 9].map((n) => <MysteryCard key={n} n={n} />)}
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map((f) => (
            <div key={f.k} className="rounded-2xl border border-line bg-panel p-4">
              <dt className="text-[12px] uppercase tracking-[0.12em] text-subtle">{f.k}</dt>
              <dd className="tnum mt-1.5 text-[18px]">{f.v}</dd>
            </div>
          ))}
        </dl>
        {isDeployed && (
          <a href={explorerContract()} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-fg">
            View contract on the Elysium explorer <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-28 border-t border-line py-14">
        <h2 className="text-[32px] font-bold tracking-[-0.04em] sm:text-[40px]">FAQ</h2>
        <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-panel">
          {site.faq.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
