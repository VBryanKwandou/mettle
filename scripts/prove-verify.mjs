/**
 * Verifies a Mettle attestation the way a sceptical employer would: a public
 * RPC node and an ed25519 library, with no call to any Mettle endpoint.
 *
 *   node scripts/prove-verify.mjs                 mint a fresh one, then check it
 *   node scripts/prove-verify.mjs <asset-address> check one that already exists
 *
 * The second form needs no issuer key, no funds and no cooperation from us,
 * which is the entire argument for putting this on a chain.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  signerIdentity,
  generateSigner,
  publicKey,
} from "@metaplex-foundation/umi";
import { create, fetchAsset, mplCore } from "@metaplex-foundation/mpl-core";
import bs58 from "bs58";

/** The issuer key as published in the README and at /protocol. */
const PUBLISHED_ISSUER = "35z7X59rtyts557Up1RAwpyYN7x2cFqcDc7RjPuNxFzr";
const ORIGIN = "https://mettlehq-five.vercel.app";

const step = (n, s) => console.log(`\n${n}. ${s}`);
const ok = (s) => console.log(`   PASS  ${s}`);
const bad = (s) => {
  console.error(`   FAIL  ${s}`);
  process.exitCode = 1;
};

const canonicalise = (p) =>
  [
    p.candidate,
    p.track,
    p.rung,
    Number(p.score).toFixed(4),
    p.seed,
    p.traceDigest,
    p.issuedAt,
  ].join("|");

const existing = process.argv[2];
let address = existing;

/* ---- issuer side: mint one, unless we were handed an address ---------- */

if (!existing) {
  const env = Object.fromEntries(
    readFileSync(new URL("../.env.local", import.meta.url), "utf8")
      .split("\n")
      .filter((l) => l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      }),
  );

  const umi = createUmi(
    env.NEXT_PUBLIC_SOLANA_RPC ?? "https://api.devnet.solana.com",
  ).use(mplCore());

  const raw = env.METTLE_ISSUER_SECRET;
  const bytes = /^[0-9a-fA-F]{64}$/.test(raw)
    ? Uint8Array.from(Buffer.from(raw, "hex"))
    : bs58.decode(raw);
  const kp =
    bytes.length === 64
      ? umi.eddsa.createKeypairFromSecretKey(bytes)
      : umi.eddsa.createKeypairFromSeed(bytes);
  umi.use(signerIdentity(createSignerFromKeypair(umi, kp)));

  step(1, "Issuer mints an attestation");
  console.log(`   issuer  ${umi.identity.publicKey.toString()}`);

  const payload = {
    candidate: umi.identity.publicKey.toString(),
    track: "solana-program-engineering",
    rung: "Professional",
    score: 0.7825,
    seed: createHash("sha256").update(`proof:${Date.now()}`).digest("hex"),
    traceDigest: createHash("sha256").update(JSON.stringify({ bursts: 6 })).digest("hex"),
    issuedAt: new Date().toISOString(),
  };

  const sig = bs58.encode(
    await umi.identity.signMessage(new TextEncoder().encode(canonicalise(payload))),
  );
  const d = Buffer.from(JSON.stringify(payload)).toString("base64url");

  const asset = generateSigner(umi);
  const built = await create(umi, {
    asset,
    name: `Mettle · ${payload.rung} · ${payload.track}`.slice(0, 32),
    uri: `${ORIGIN}/api/metadata?d=${d}&sig=${sig}`,
    owner: publicKey(payload.candidate),
  }).sendAndConfirm(umi, { confirm: { commitment: "finalized" } });

  address = asset.publicKey.toString();
  console.log(`   asset   ${address}`);
  console.log(`   tx      ${bs58.encode(built.signature)}`);
} else {
  step(1, "Checking an attestation that already exists");
  console.log(`   asset   ${address}`);
  console.log("   no issuer key loaded, no funds required");
}

/* ---- verifier side: a stranger holding only the address --------------- */

step(2, "Read the asset from a public RPC node");

// A fresh client with no issuer identity attached: this is what someone
// outside the project has to work with.
const cold = createUmi("https://api.devnet.solana.com").use(mplCore());

let read;
let lastErr;
for (let i = 0; i < 12; i++) {
  try {
    read = await fetchAsset(cold, publicKey(address), { skipDerivePlugins: true });
    break;
  } catch (e) {
    lastErr = e;
    await new Promise((r) => setTimeout(r, 2500));
  }
}
if (!read) {
  bad(`the asset could not be read: ${lastErr?.message ?? lastErr}`);
  process.exit(1);
}
ok(`found, held by ${read.owner.toString()}`);

step(3, "Update authority matches the published issuer key");
const authority =
  read.updateAuthority.type === "Address"
    ? read.updateAuthority.address.toString()
    : null;
authority === PUBLISHED_ISSUER
  ? ok(`authority ${authority}`)
  : bad(`authority is ${authority}, expected ${PUBLISHED_ISSUER}`);

step(4, "Payload and signature come out of the on-chain URI");
const q = new URL(read.uri).searchParams;
const gotD = q.get("d");
const gotSig = q.get("sig");
if (!gotD || !gotSig) {
  bad("the URI carries no payload and signature; nothing further can be checked");
  process.exit(1);
}
ok("both recovered from chain, no Mettle server contacted");

step(5, "Signature verifies against the canonical payload");
const decoded = JSON.parse(Buffer.from(gotD, "base64url").toString("utf8"));
const rebuilt = canonicalise(decoded);
const valid = cold.eddsa.verify(
  new TextEncoder().encode(rebuilt),
  bs58.decode(gotSig),
  publicKey(PUBLISHED_ISSUER),
);
valid ? ok(`ed25519 holds over "${rebuilt.slice(0, 46)}…"`) : bad("signature did not verify");

step(6, "A tampered score is rejected");
const tampered = rebuilt.replace(Number(decoded.score).toFixed(4), "0.9900");
const stillValid = cold.eddsa.verify(
  new TextEncoder().encode(tampered),
  bs58.decode(gotSig),
  publicKey(PUBLISHED_ISSUER),
);
stillValid ? bad("a forged score verified, which would be fatal") : ok("forgery rejected");

step(7, "The holder is the candidate named in the payload");
read.owner.toString() === decoded.candidate
  ? ok("holder matches")
  : bad(`held by ${read.owner.toString()}, payload names ${decoded.candidate}`);

console.log(`\nscore     ${(decoded.score * 100).toFixed(0)}/100 · ${decoded.rung} · ${decoded.track}`);
console.log(`explorer  https://explorer.solana.com/address/${address}?cluster=devnet`);
console.log(process.exitCode ? "\nSOME CHECKS FAILED" : "\nall seven checks passed");
