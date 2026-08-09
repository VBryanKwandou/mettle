import { NextRequest } from "next/server";
import { canonicalise, type AttestationPayload } from "@/lib/attestation";
import {
  readAsset,
  issuerAddress,
  verifyPayloadSignature,
  CLUSTER,
} from "@/lib/solana-server";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Two independent checks, both of which an employer could run themselves:
 *   1. the asset exists on devnet and is owned by the address it names;
 *   2. the issuer signature over the canonical payload holds.
 */
export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("asset")?.trim();
  const d = req.nextUrl.searchParams.get("d");
  const sig = req.nextUrl.searchParams.get("sig");

  const out: Record<string, unknown> = { cluster: CLUSTER };

  try {
    out.issuer = issuerAddress();
  } catch {
    out.issuer = null;
  }

  if (d) {
    try {
      const payload = JSON.parse(
        Buffer.from(d, "base64url").toString("utf8"),
      ) as AttestationPayload;
      out.payload = payload;
      out.canonical = canonicalise(payload);

      if (sig && out.issuer) {
        out.signatureValid = verifyPayloadSignature(payload, sig);
      }
    } catch {
      out.payloadError = "The encoded payload could not be read.";
    }
  }

  if (address) {
    try {
      out.asset = await readAsset(address);
      out.onChain = true;
      out.explorer = `https://explorer.solana.com/address/${address}?cluster=${CLUSTER}`;
    } catch (err) {
      out.onChain = false;
      out.assetError =
        err instanceof Error ? err.message : "The asset could not be read from devnet.";
    }
  }

  if (!address && !d) {
    return Response.json(
      { error: "Supply an asset address, or an encoded payload." },
      { status: 400 },
    );
  }

  return Response.json(out);
}
