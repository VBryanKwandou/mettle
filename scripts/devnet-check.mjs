/**
 * Proves the on-chain half of the system end to end: funds check, real mint,
 * read-back, and signature verification. Run with `node scripts/devnet-check.mjs`.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  signerIdentity,
  generateSigner,
  publicKey,
  sol,
} from "@metaplex-foundation/umi";
import { create, fetchAsset, mplCore } from "@metaplex-foundation/mpl-core";
import bs58 from "bs58";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const RPC = env.NEXT_PUBLIC_SOLANA_RPC ?? "https://api.devnet.solana.com";
const umi = createUmi(RPC).use(mplCore());

const raw = env.METTLE_ISSUER_SECRET;
const bytes = /^[0-9a-fA-F]{64}$/.test(raw)
  ? Uint8Array.from(Buffer.from(raw, "hex"))
  : bs58.decode(raw);
const kp =
  bytes.length === 64
    ? umi.eddsa.createKeypairFromSecretKey(bytes)
    : umi.eddsa.createKeypairFromSeed(bytes);
umi.use(signerIdentity(createSignerFromKeypair(umi, kp)));

const issuer = umi.identity.publicKey.toString();
console.log("issuer      ", issuer);

const balance = await umi.rpc.getBalance(umi.identity.publicKey);
const solBalance = Number(balance.basisPoints) / 1e9;
console.log("balance     ", solBalance.toFixed(6), "SOL");

if (solBalance < 0.01) {
  console.error("\nNot enough devnet SOL to mint.");
  console.error("Fund it at https://faucet.solana.com with the address above, then rerun.");
  process.exit(1);
}

const payload = {
  candidate: issuer,
  track: "backend-systems",
  rung: "Professional",
  score: 0.81,
  seed: createHash("sha256").update(`${issuer}:backend-systems:${Date.now()}`).digest("hex"),
  traceDigest: createHash("sha256").update(JSON.stringify({ smoke: true })).digest("hex"),
  issuedAt: new Date().toISOString(),
};

const canonical = [
  payload.candidate,
  payload.track,
  payload.rung,
  payload.score.toFixed(4),
  payload.seed,
  payload.traceDigest,
  payload.issuedAt,
].join("|");

const sig = await umi.identity.signMessage(new TextEncoder().encode(canonical));
const sigB58 = bs58.encode(sig);
const sigOk = umi.eddsa.verify(
  new TextEncoder().encode(canonical),
  sig,
  umi.identity.publicKey,
);
console.log("issuer sig  ", sigB58.slice(0, 24) + "…", sigOk ? "VERIFIED" : "INVALID");

const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
const uri = `https://mettlehq-five.vercel.app/api/metadata?d=${encoded}`;

const asset = generateSigner(umi);
console.log("\nminting…");
const res = await create(umi, {
  asset,
  name: `Mettle · ${payload.rung} · ${payload.track}`.slice(0, 32),
  uri,
  owner: publicKey(payload.candidate),
}).sendAndConfirm(umi, { confirm: { commitment: "confirmed" } });

const txSig = bs58.encode(res.signature);
console.log("asset       ", asset.publicKey.toString());
console.log("tx          ", txSig);
console.log("explorer    ", `https://explorer.solana.com/tx/${txSig}?cluster=devnet`);

const readBack = await fetchAsset(umi, asset.publicKey, { skipDerivePlugins: true });
console.log("\nread back from chain:");
console.log("  name      ", readBack.name);
console.log("  owner     ", readBack.owner.toString());
console.log("  uri       ", readBack.uri.slice(0, 60) + "…");
console.log("\nasset explorer:", `https://explorer.solana.com/address/${asset.publicKey}?cluster=devnet`);
