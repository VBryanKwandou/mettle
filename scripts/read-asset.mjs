import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { publicKey } from "@metaplex-foundation/umi";
import { fetchAsset, mplCore } from "@metaplex-foundation/mpl-core";

const address = process.argv[2];
if (!address) {
  console.error("usage: node scripts/read-asset.mjs <asset-address>");
  process.exit(1);
}

const umi = createUmi("https://api.devnet.solana.com").use(mplCore());

for (let attempt = 1; attempt <= 6; attempt++) {
  try {
    const a = await fetchAsset(umi, publicKey(address), { skipDerivePlugins: true });
    console.log("found on attempt", attempt);
    console.log("  address ", a.publicKey.toString());
    console.log("  name    ", a.name);
    console.log("  owner   ", a.owner.toString());
    console.log("  uri     ", a.uri);
    console.log("\nexplorer:", `https://explorer.solana.com/address/${address}?cluster=devnet`);
    process.exit(0);
  } catch {
    console.log(`attempt ${attempt}: not visible yet, waiting…`);
    await new Promise((r) => setTimeout(r, 2500));
  }
}
console.error("Asset never became readable.");
process.exit(1);
