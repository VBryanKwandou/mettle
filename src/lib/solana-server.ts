import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  signerIdentity,
  generateSigner,
  publicKey,
  type Umi,
} from "@metaplex-foundation/umi";
import { create, fetchAsset, mplCore } from "@metaplex-foundation/mpl-core";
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
};

/**
 * Mints the attestation as a Metaplex Core asset addressed to the candidate.
 * Core rather than Bubblegum: one account, no merkle tree to fund or maintain,
 * and roughly 0.003 SOL per mint.
 */
export async function mintAttestation(
  p: AttestationPayload,
  metadataUri: string,
): Promise<MintResult> {
  const umi = issuerUmi();
  const asset = generateSigner(umi);
  const issuerSig = await signPayload(p);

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
    updateAuthority: asset.updateAuthority,
  };
}
