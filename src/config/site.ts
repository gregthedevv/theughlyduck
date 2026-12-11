/**
 * All copy and settings for The Ughly Duck mint site live here.
 * On-chain values (price, supply, wallet cap) are read from the contract; the numbers below are
 * what the site shows before the contract address is set.
 */

export type PageId = "mint" | "terms" | "privacy" | "signup" | "signin";

export const site = {
  brand: {
    name: "The Ughly Duck",
    short: "Ughly Duck",
    locale: "en-US",
    currency: "USD",
  },

  nav: {
    signIn: "Connect wallet",
    signOut: "Disconnect",
  },

  app: {
    connect: "Connect",
    links: [
      { label: "Mint", target: "mint" },
      { label: "Tasks", target: "tasks" },
      { label: "Collection", target: "collection" },
      { label: "FAQ", target: "faq" },
    ],
  },

  /** Shown until the contract address is set (VITE_NFT_CONTRACT). Keep in sync with the deploy settings. */
  collection: {
    symbol: "TUD",
    supply: 111,
    network: "Elysium",
    standard: "ERC-721",
    phases: [
      { id: 1, name: "Free mint", who: "Free mint list", price: "0", maxPerWallet: 1, cap: 10 },
      { id: 2, name: "Whitelist", who: "Whitelist", price: "0.1", maxPerWallet: 2, cap: 50 },
      { id: 3, name: "Public", who: "Everyone", price: "0.25", maxPerWallet: 2, cap: 0 },
    ],
  },

  hero: {
    kicker: "111 ducks on Elysium",
    title: "The Ughly Duck",
    lede: "111 hand-made ducks that never made it into the pretty pond. Minted on Elysium, the fast Layer 2 next to Hyperliquid.",
  },

  mint: {
    soon: "Mint opens soon",
    soonNote: "The contract isn't live yet. Follow along so you don't miss the start.",
    closed: "Mint is closed right now",
    notListed: "Not on the list for this phase",
    soldOut: "Sold out",
    cta: (n: number) => `Mint ${n} ${n === 1 ? "duck" : "ducks"}`,
    connect: "Connect wallet to mint",
    switch: "Switch to Elysium",
    gasNote: "You pay the mint price plus a small HYPE gas fee on Elysium.",
  },

  /**
   * Whitelist tasks on X. Set the account and the post, then redeploy:
   * xHandle: "theughlyduck" (without @) · tweetUrl: "https://x.com/theughlyduck/status/1234567890"
   */
  tasks: {
    xHandle: "tudnftclub",
    tweetUrl: "https://x.com/tudnftclub/status/2129425279227421046",
    title: "Earn a whitelist spot",
    note: "Do the three tasks on X, then submit your wallet address and X username. The team checks entries and adds picked wallets to the whitelist before the phase starts.",
    soon: "Tasks open soon. The X post isn't up yet.",
    sent: "Entry sent. If you're picked, this wallet is added to the whitelist; the mint card shows it when the whitelist starts.",
  },

  gallery: {
    title: "Meet the ducks",
    note: "Artwork reveals after mint. Until then every duck shows the same mystery card.",
    /** Add preview image paths (e.g. "/previews/1.png") when the art is ready. */
    previews: [] as string[],
  },

  faq: [
    { q: "How does the mint work?", a: "Three phases, one after another. Free mint: 10 ducks for the free mint list, 1 per wallet. Whitelist: 50 ducks at 0.1 HYPE, 2 per wallet. Public: the rest at 0.25 HYPE, 2 per wallet, open to everyone." },
    { q: "How do I get on the free mint or whitelist?", a: "Whitelist: do the tasks on this page (follow, like and retweet on X) and submit your wallet address with your X username. The team checks entries and adds picked wallets before the whitelist starts. Free mint list: set by the team. The mint card tells you if your wallet is on a list." },
    { q: "Can I mint in more than one phase?", a: "Yes. Limits count per phase, so a wallet on both lists can mint in free mint, whitelist and public." },
    { q: "Which network is it on?", a: "Elysium (chain 99901), Kinetiq's Layer 2 next to Hyperliquid. Gas is paid in HYPE. When you connect, your wallet is offered a switch to Elysium." },
    { q: "When do I see my duck?", a: "Right after minting you own a numbered duck. The artwork is revealed after mint; until then it shows a mystery card." },
    { q: "Is this an investment?", a: "No. The Ughly Duck is a collectible. There's no promise of value, rewards or returns." },
  ],

  /** Terms and Privacy. Plain-language starting point; have a lawyer review before relying on it. */
  legal: {
    updated: "December 11, 2026",
    terms: {
      title: "Terms of use",
      intro: "These terms apply when you use this website to view or mint The Ughly Duck. By using it you agree to them.",
      sections: [
        { h: "What this is", p: "The Ughly Duck is a collection of 111 ERC-721 tokens on the Elysium network. This website lets you mint them from your own wallet. Minting happens on-chain through a smart contract; the website never holds your funds." },
        { h: "A collectible, not an investment", p: "A duck is a digital collectible. It carries no promise of value, profit, rewards, dividends or utility. Its price on any marketplace can go to zero." },
        { h: "Your wallet, your responsibility", p: "You connect your own self-custody wallet and approve every transaction yourself. Check each request before you sign it. We will never ask for your seed phrase or private key." },
        { h: "Smart contract risk", p: "The contract has been tested but not independently audited. Blockchains, wallets and networks can fail or be attacked, and transactions can't be reversed." },
        { h: "Artwork and metadata", p: "Owning a duck gives you the token and the right to display its artwork for personal use. Before reveal, every token shows the same placeholder. The creator may update metadata until it is locked on-chain." },
        { h: "Eligibility", p: "You are responsible for making sure minting and holding NFTs is legal where you live." },
        { h: "No warranty", p: "The site and contract are provided as is, without warranties of any kind. To the extent the law allows, the creators are not liable for losses from using them." },
        { h: "Changes", p: "These terms may change. The date at the top shows the latest version." },
      ],
    },
    privacy: {
      title: "Privacy policy",
      intro: "This site is built to collect as little as possible. There are no accounts, no email sign-up and no tracking cookies.",
      sections: [
        { h: "What we don't collect", p: "We don't ask for your name, email or ID, and we don't use analytics or advertising trackers. The only thing you can choose to send us is a whitelist task entry (see below)." },
        { h: "Whitelist task entries", p: "If you send a whitelist entry, we store your wallet address and the X username you typed so the team can check the tasks. It's used only to build the whitelist." },
        { h: "Your wallet address", p: "When you connect a wallet, its public address is used in your browser to read how many ducks you've minted and to send your mint transaction. Your session isn't stored: it ends when you close or reload the page." },
        { h: "Services your browser talks to", p: "The site's code in your browser connects directly to the Elysium RPC (contract data and transactions), your wallet extension or app, and Google Fonts. Each sees your IP address under its own privacy policy." },
        { h: "Hosting", p: "The site is hosted on Vercel, which may keep standard server logs such as IP address, browser type and time of request." },
        { h: "Blockchain data is public", p: "Mints and transfers on Elysium are public by design. Anyone can look up a wallet address on a block explorer." },
      ],
    },
  },

  footer: {
    copyright: "© 2026 The Ughly Duck",
    disclaimer: "A digital collectible on Elysium. Not an investment. Smart contract not independently audited.",
    links: [
      { label: "Terms", page: "terms" as PageId },
      { label: "Privacy", page: "privacy" as PageId },
    ],
    /** Add the collection's X profile when it exists, e.g. "https://x.com/..." */
    x: "https://x.com/tudnftclub",
  },
} as const;
