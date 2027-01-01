import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  signerIdentity,
  generateSigner,
  publicKey,
  type Umi,
} from "@metaplex-foundation/umi";
import {
  create,
  fetchAsset,
  mplCore,
  getAssetV1GpaBuilder,
  Key,
} from "@metaplex-foundation/mpl-core";
import bs58 from "bs58";
import {
  canonicalise,
  type AttestationPayload,
} from "./attestation";

export const RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC ?? "https://api.devnet.solana.com";

export const CLUSTER = "devnet";

/**
 * Accepts either a 32-byte hex seed or a 64-byte base58 secret key, because the
 * two wallets we run on devnet were exported in different formats.
 */
function secretKeyBytes(raw: string): Uint8Array {
  const trimmed = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Uint8Array.from(Buffer.from(trimmed, "hex"));
  }
  const decoded = bs58.decode(trimmed);
  if (decoded.length !== 64 && decoded.length !== 32) {
    throw new Error(`Unexpected issuer key length: ${decoded.length}`);
  }
  return decoded;
}

let cached: Umi | null = null;

export function issuerUmi(): Umi {
  if (cached) return cached;

  const raw = process.env.METTLE_ISSUER_SECRET;
  if (!raw) {
    throw new Error(
      "METTLE_ISSUER_SECRET is not set. Attestation minting is unavailable.",
    );
  }

  const umi = createUmi(RPC).use(mplCore());
  const bytes = secretKeyBytes(raw);
  const kp =
    bytes.length === 64
      ? umi.eddsa.createKeypairFromSecretKey(bytes)
      : umi.eddsa.createKeypairFromSeed(bytes);

  umi.use(signerIdentity(createSignerFromKeypair(umi, kp)));
  cached = umi;
  return umi;
}

export function issuerAddress(): string {
  return issuerUmi().identity.publicKey.toString();
}

/** Signs the canonical payload with the issuer key. Verifiable offline. */
export async function signPayload(p: AttestationPayload): Promise<string> {
  const umi = issuerUmi();
  const message = new TextEncoder().encode(canonicalise(p));
  const sig = await umi.identity.signMessage(message);
  return bs58.encode(sig);
}

export type MintResult = {
  asset: string;
  signature: string;
  explorer: string;
  issuer: string;
  issuerSig: string;
  metadataUri: string;
};

/**
 * Mints the attestation as a Metaplex Core asset addressed to the candidate.
 * Core rather than Bubblegum: one account, no merkle tree to fund or maintain,
 * and roughly 0.003 SOL per mint.
 */
export async function mintAttestation(
  p: AttestationPayload,
  origin: string,
): Promise<MintResult> {
  const umi = issuerUmi();
  const asset = generateSigner(umi);
  const issuerSig = await signPayload(p);

  // The signature is written into the on-chain URI, not merely handed to the
  // candidate. Anyone holding the asset address can therefore recover both the
  // payload and the signature over it without asking us for anything.
  const encoded = Buffer.from(JSON.stringify(p)).toString("base64url");
  const metadataUri = `${origin}/api/metadata?d=${encoded}&sig=${issuerSig}`;

  const name = `Mettle · ${p.rung} · ${p.track}`.slice(0, 32);

  const built = await create(umi, {
    asset,
    name,
    uri: metadataUri,
    owner: publicKey(p.candidate),
  }).sendAndConfirm(umi, { confirm: { commitment: "confirmed" } });

  const signature = bs58.encode(built.signature);

  return {
    asset: asset.publicKey.toString(),
    signature,
    explorer: `https://explorer.solana.com/tx/${signature}?cluster=${CLUSTER}`,
    issuer: umi.identity.publicKey.toString(),
    issuerSig,
    metadataUri,
  };
}

/** Recomputes the canonical string and checks it against the issuer key. */
export function verifyPayloadSignature(
  p: AttestationPayload,
  signatureBase58: string,
): boolean {
  const umi = issuerUmi();
  try {
    return umi.eddsa.verify(
      new TextEncoder().encode(canonicalise(p)),
      bs58.decode(signatureBase58),
      umi.identity.publicKey,
    );
  } catch {
    return false;
  }
}

/**
 * A freshly minted asset is not immediately readable at the commitment the
 * default RPC serves, so a verify performed seconds after a run would otherwise
 * report "not found" for something that plainly exists. Retry briefly.
 */
export async function readAsset(address: string, attempts = 4) {
  const umi = issuerUmi();
  let lastError: unknown;

  for (let i = 0; i < attempts; i++) {
    try {
      return await readAssetOnce(umi, address);
    } catch (err) {
      lastError = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 1200));
    }
  }
  throw lastError;
}

async function readAssetOnce(umi: Umi, address: string) {
  const asset = await fetchAsset(umi, publicKey(address), {
    skipDerivePlugins: true,
  });
  return {
    address: asset.publicKey.toString(),
    name: asset.name,
    uri: asset.uri,
    owner: asset.owner.toString(),
    // Flattened to a plain address: this is the field that separates a real
    // attestation from anyone else's asset wearing the same name.
    authority:
      asset.updateAuthority.type === "Address"
        ? (asset.updateAuthority.address?.toString() ?? null)
        : null,
  };
}

export type HeldAttestation = {
  address: string;
  name: string;
  owner: string;
  payload: AttestationPayload | null;
  /** False for assets minted before the signature was committed on chain. */
  signaturePresent: boolean;
  signatureValid: boolean;
  explorer: string;
};

/**
 * Every Core asset the wallet holds that was minted by our issuer key, with the
 * signature on each one rechecked rather than trusted. Holding an asset that
 * merely calls itself a Mettle attestation proves nothing, so the authority
 * check is what actually filters here.
 */
export async function listAttestations(owner: string): Promise<HeldAttestation[]> {
  const umi = issuerUmi();
  const issuer = umi.identity.publicKey.toString();

  const assets = await getAssetV1GpaBuilder(umi)
    .whereField("key", Key.AssetV1)
    .whereField("owner", publicKey(owner))
    .getDeserialized();

  const mine = assets.filter(
    (a) =>
      a.updateAuthority.type === "Address" &&
      a.updateAuthority.address?.toString() === issuer,
  );

  return mine
    .map((a) => {
      const { d, sig } = unpackUri(a.uri);
      let payload: AttestationPayload | null = null;
      try {
        if (d) payload = JSON.parse(Buffer.from(d, "base64url").toString("utf8"));
      } catch {
        payload = null;
      }

      return {
        address: a.publicKey.toString(),
        name: a.name,
        owner: a.owner.toString(),
        payload,
        signaturePresent: Boolean(sig),
        signatureValid: Boolean(payload && sig && verifyPayloadSignature(payload, sig)),
        explorer: `https://explorer.solana.com/address/${a.publicKey}?cluster=${CLUSTER}`,
      };
    })
    .sort((x, y) =>
      (y.payload?.issuedAt ?? "").localeCompare(x.payload?.issuedAt ?? ""),
    );
}

/**
 * Pulls the payload and issuer signature back out of an on-chain URI. Nothing
 * here needs our database, because there isn't one.
 */
export function unpackUri(uri: string): { d: string | null; sig: string | null } {
  try {
    const q = new URL(uri).searchParams;
    return { d: q.get("d"), sig: q.get("sig") };
  } catch {
    return { d: null, sig: null };
  }
}
