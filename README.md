# Mettle

**Proof you can actually do it.**

A language model clears a standard take-home in under ten seconds. Every coding
certificate issued this year therefore certifies nothing, and putting those same
certificates on a blockchain only makes an empty claim permanent.

Mettle is the other approach. It writes a fresh assessment for each candidate at
the moment they sit down, records how the problem was solved rather than only
what was submitted, cross-examines the submission, and signs the outcome onto
Solana as an asset the candidate owns and we cannot revoke.

**Live: [mettlehq-five.vercel.app](https://mettlehq-five.vercel.app)** · Solana devnet

---

## What actually runs

| Piece | State |
| --- | --- |
| Single-use paper generated per sitting, seeded by wallet and start time | Working |
| Three written items, one build task, three defence questions | Working |
| Process trace: edit bursts, paste ratio, focus changes, timing | Working |
| Adversarial grading weighted 25 / 30 / 45 toward the defence | Working |
| Metaplex Core attestation minted to the candidate on devnet | Working, verified on chain |
| Independent verification against the cluster and the issuer signature | Working |
| Issuer signature committed into the on-chain URI, not merely handed over | Working |
| Wallet holdings rebuilt from a program-account query, each signature rechecked | Working |
| Six preparation tracks, 21 modules, 88 lessons | Content in repo |
| The Adversary as a study partner that refuses to give answers | Working |

A real attestation minted by this codebase, carrying its own signature:

- asset [`kcFnEsgsBeSTqYtg4sRcquF9G4bVKA1pNNj7DHy8ovx`](https://explorer.solana.com/address/kcFnEsgsBeSTqYtg4sRcquF9G4bVKA1pNNj7DHy8ovx?cluster=devnet)
- issuer `35z7X59rtyts557Up1RAwpyYN7x2cFqcDc7RjPuNxFzr`

## Why the credential is worth something

The design constraint is that verification must never touch a Mettle server.

1. Fetch the Core asset from any devnet RPC node.
2. Pull the payload and the issuer signature out of its URI. Both are written
   into the asset at mint time, so neither depends on us serving anything.
3. Rebuild the canonical string and verify the ed25519 signature against the
   published issuer key.
4. Check the update authority is that same key, which is what separates a real
   attestation from anyone else's asset wearing the same name.

If this project shuts down, all four steps still work. We cannot revoke an
attestation, cannot expire it behind a subscription, and cannot charge for a
lookup. Those are commercially inconvenient properties and they are the reason
the artefact means anything.

Run the whole check the way a sceptical employer would, with no issuer key and
no funds:

```bash
node scripts/prove-verify.mjs kcFnEsgsBeSTqYtg4sRcquF9G4bVKA1pNNj7DHy8ovx
node scripts/probe-holdings.mjs 35z7X59rtyts557Up1RAwpyYN7x2cFqcDc7RjPuNxFzr
```

The full specification, including what the system does **not** solve, is at
`/protocol`.

## Stack

Next.js 16 · React 19 · Tailwind 4 · Motion · Groq (Llama 3.3 70B) ·
Metaplex Core · Solana devnet

No wallet-adapter bundle: the Wallet Standard providers Phantom and Solflare
inject are enough to read an address, and the adapter costs several hundred
kilobytes to do the same job.

## Running it

```bash
npm install
cp .env.example .env.local   # fill in the three values
npm run dev
```

`METTLE_ISSUER_SECRET` accepts a 32-byte hex seed or a 64-byte base58 secret key.
Point it at a devnet wallet only.

Prove the on-chain path end to end, including a real mint:

```bash
node scripts/devnet-check.mjs
node scripts/read-asset.mjs <asset-address>
```

## Layout

```
src/app/            routes; api/run/* is the assessment pipeline
src/components/     landing sections, run console, verification
src/lib/
  curriculum.ts     tracks, modules, lessons, and what each run probes
  adversary.ts      paper generation, defence, grading
  attestation.ts    seed derivation, canonical form, scoring bands
  solana-server.ts  issuer identity, minting, signature verification
scripts/            devnet proofs
brand.md            colour, type, voice, and the mark's construction
```

## Honest limits

A determined candidate with a second machine and a co-operative friend can still
defeat the defence stage. The process trace raises the cost of cheating; it does
not eliminate it, and any vendor claiming otherwise is selling something.

Grading runs on a language model and inherits every weakness of one. The pass
rates shown in the interface are illustrative calibration targets, not measured
outcomes from a population.

Issuer key compromise would allow forged attestations until the key is rotated,
and because there is no revocation path, a rotation invalidates nothing already
issued. That cost sits on the side of candidate ownership deliberately.
