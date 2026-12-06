# The Ughly Duck — mint site

111 ERC-721 ducks on **Elysium mainnet** (Kinetiq, chain ID `99901`), minted for **0.01 HYPE** each, max **5 per wallet**.

- Contract: [`public/contracts/UghlyDuck.sol`](public/contracts/UghlyDuck.sol) (OpenZeppelin 5.1 ERC-721 + Ownable, vendored next to it)
- Tests: [`test/UghlyDuck.t.sol`](test/UghlyDuck.t.sol) (Foundry; GitHub Actions runs them on every contract change)
- Web: React + Vite + Tailwind (`src/`), wallet-only sign-in with two confirmations, Elysium network switch
- Owner tools: `/deploy.html` (compile, deploy and manage from your wallet, works in a phone wallet browser)

## What the contract does

| Function | Who | Effect |
| --- | --- | --- |
| `mint(quantity)` | anyone | pays `price × quantity` in HYPE, only while the mint is open, within supply and the per-wallet cap |
| `setMintOpen(bool)` | owner | open / close the public mint (starts **closed**) |
| `ownerMint(to, quantity)` | owner | free mint for team or giveaways, still capped by max supply |
| `setPrice`, `setMaxPerWallet` | owner | change price / cap |
| `setHiddenURI(uri)` | owner | metadata shown before reveal (one URI for all tokens) |
| `setBaseURI(base)` | owner | reveal: `tokenURI(id) = base + id + ".json"` |
| `lockMetadata()` | owner | freeze metadata forever (after reveal) |
| `withdraw(to)` | owner | send the mint proceeds (HYPE) to an address |

Token ids run 1…111. The owner can **never** raise the supply. Not independently audited.

## 1. Deploy (from your phone)

1. Open `https://<your-domain>/deploy.html` **inside your wallet app's browser** (MetaMask, Rabby, OKX…), on Elysium with a little HYPE for gas.
2. **Connect** → **Compile** → check the values (The Ughly Duck, TUD, 111, 0.01, 5) → **Deploy contract**. Copy the address.
3. Vercel → Project → **Settings → Environment Variables**: `VITE_NFT_CONTRACT` = that address → **Redeploy**.
4. Back on `/deploy.html` → step 4 → **Open mint** when you're ready.

Optional: verify the contract on the Elysium explorer (Blockscout) → **Verify & Publish** → *Solidity (Standard JSON input)*,
compiler `v0.8.24+commit.e11b9ed9`, upload the file from **Download verification JSON**, paste the constructor
arguments shown after deploy.

## 2. Artwork and reveal

Before reveal every duck shows `public/metadata/hidden.json` (a "Revealing soon" card).

To reveal, upload one JSON per token, named `1.json` … `111.json`, each like:

```json
{ "name": "The Ughly Duck #1", "description": "…", "image": "https://<host>/images/1.png", "attributes": [] }
```

They can live in this repo (`public/metadata/` + `public/images/`) or on IPFS. Then on `/deploy.html` → **Reveal**
with the folder URL ending in `/` (e.g. `https://<your-domain>/metadata/`). When everything looks right, **Lock metadata**.

## 3. Logo

Replace `src/assets/logo.svg` (navbar, cards) and `public/favicon.svg` with the real logo.

## Run locally

```bash
npm install
cp .env.example .env.local   # set VITE_NFT_CONTRACT
npm run dev
```

Contract tests:

```bash
git clone --depth 1 https://github.com/foundry-rs/forge-std lib/forge-std
forge test -vvv
```
