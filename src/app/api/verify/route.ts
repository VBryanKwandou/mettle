import { NextRequest } from "next/server";
import { canonicalise, type AttestationPayload } from "@/lib/attestation";
import {
  readAsset,
  issuerAddress,
  verifyPayloadSignature,
  unpackUri,
  CLUSTER,
} from "@/lib/solana-server";

export const runtime = "nodejs";
export const maxDuration = 30;

function decode(d: string): AttestationPayload {
  return JSON.parse(Buffer.from(d, "base64url").toString("utf8"));
}

/**
 * Three independent checks, all of which an employer could run themselves with
 * an RPC node and an ed25519 library:
 *   1. the asset exists on devnet and is owned by the address it names;
 *   2. its update authority is the published Mettle issuer, so the asset was
 *      not minted by someone else copying the name and metadata shape;
 *   3. the issuer signature over the canonical payload holds.
 *
 * The payload and the signature are recovered from the asset's own URI, so an
 * asset address on its own is sufficient. Query parameters are accepted only as
 * a fallback for checking an attestation whose mint has not yet settled.
 */
export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("asset")?.trim();
  const out: Record<string, unknown> = { cluster: CLUSTER };

  let issuer: string | null = null;
  try {
    issuer = issuerAddress();
  } catch {
    issuer = null;
  }
  out.issuer = issuer;

  let d = req.nextUrl.searchParams.get("d");
  let sig = req.nextUrl.searchParams.get("sig");

  if (!address && !d) {
    return Response.json(
      { error: "Supply an asset address, or an encoded payload." },
      { status: 400 },
    );
  }

  if (address) {
    try {
      const asset = await readAsset(address);
      out.asset = asset;
      out.onChain = true;
      out.explorer = `https://explorer.solana.com/address/${address}?cluster=${CLUSTER}`;

      const fromChain = unpackUri(asset.uri);
      // Anything committed on chain outranks what the link happened to carry.
      if (fromChain.d) d = fromChain.d;
      if (fromChain.sig) sig = fromChain.sig;

      out.issuedByMettle = Boolean(issuer && asset.authority === issuer);
    } catch (err) {
      out.onChain = false;
      out.assetError =
        err instanceof Error ? err.message : "The asset could not be read from devnet.";
    }
  }

  if (d) {
    try {
      const payload = decode(d);
      out.payload = payload;
      out.canonical = canonicalise(payload);

      if (sig) {
        out.issuerSig = sig;
        out.signatureValid = issuer ? verifyPayloadSignature(payload, sig) : undefined;
      }

      // A payload naming one owner attached to an asset held by another is a
      // transferred or reassembled credential, and is worth saying out loud.
      const onChainOwner = (out.asset as { owner?: string } | undefined)?.owner;
      if (onChainOwner) {
        out.ownerMatchesPayload = onChainOwner === payload.candidate;
      }
    } catch {
      out.payloadError = "The encoded payload could not be read.";
    }
  }

  return Response.json(out);
}
