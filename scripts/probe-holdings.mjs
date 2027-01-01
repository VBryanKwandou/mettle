/**
 * The same program-account query /api/holdings runs, executed against a public
 * devnet node with no issuer key loaded.
 *
 *   node scripts/probe-holdings.mjs <wallet>
 */
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { publicKey } from "@metaplex-foundation/umi";
import { getAssetV1GpaBuilder, mplCore, Key } from "@metaplex-foundation/mpl-core";
import bs58 from "bs58";

const PUBLISHED_ISSUER = "35z7X59rtyts557Up1RAwpyYN7x2cFqcDc7RjPuNxFzr";
const wallet = process.argv[2] ?? PUBLISHED_ISSUER;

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

const umi = createUmi("https://api.devnet.solana.com").use(mplCore());

const assets = await getAssetV1GpaBuilder(umi)
  .whereField("key", Key.AssetV1)
  .whereField("owner", publicKey(wallet))
  .getDeserialized();

const mine = assets.filter(
  (a) =>
    a.updateAuthority.type === "Address" &&
    a.updateAuthority.address?.toString() === PUBLISHED_ISSUER,
);

console.log(`wallet    ${wallet}`);
console.log(`core held ${assets.length}, minted by the issuer ${mine.length}\n`);

for (const a of mine) {
  const q = (() => {
    try {
      return new URL(a.uri).searchParams;
    } catch {
      return new URLSearchParams();
    }
  })();
  const d = q.get("d");
  const sig = q.get("sig");

  let payload = null;
  try {
    if (d) payload = JSON.parse(Buffer.from(d, "base64url").toString("utf8"));
  } catch {}

  const valid =
    payload && sig
      ? umi.eddsa.verify(
          new TextEncoder().encode(canonicalise(payload)),
          bs58.decode(sig),
          publicKey(PUBLISHED_ISSUER),
        )
      : false;

  console.log(a.publicKey.toString());
  console.log(
    payload
      ? `  ${(payload.score * 100).toFixed(0)}/100 · ${payload.rung} · ${payload.track} · ${payload.issuedAt}`
      : "  payload unreadable",
  );
  console.log(`  signature ${valid ? "holds" : "missing or invalid"}`);
}
