import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { publicKey } from "@metaplex-foundation/umi";
import { mplCore, getAssetV1GpaBuilder, Key } from "@metaplex-foundation/mpl-core";

const owner = process.argv[2];
const umi = createUmi("https://api.devnet.solana.com").use(mplCore());
const t0 = Date.now();
try {
  const assets = await getAssetV1GpaBuilder(umi)
    .whereField("key", Key.AssetV1)
    .whereField("owner", publicKey(owner))
    .getDeserialized();
  console.log("ok", assets.length, "assets in", Date.now() - t0, "ms");
  for (const a of assets.slice(0, 5)) {
    console.log(" -", a.publicKey.toString(), "|", a.name);
  }
} catch (e) {
  console.log("FAILED after", Date.now() - t0, "ms:", e.message?.slice(0, 200));
}
