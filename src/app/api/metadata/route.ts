import { NextRequest } from "next/server";
import { canonicalise, type AttestationPayload } from "@/lib/attestation";

export const runtime = "nodejs";

/**
 * Metaplex metadata for an attestation. Stateless by design: the payload rides
 * in the URL, so there is no database whose loss would break every asset we
 * ever minted.
 */
export async function GET(req: NextRequest) {
  const d = req.nextUrl.searchParams.get("d");
  if (!d) return Response.json({ error: "Missing payload." }, { status: 400 });

  let p: AttestationPayload;
  try {
    p = JSON.parse(Buffer.from(d, "base64url").toString("utf8"));
  } catch {
    return Response.json({ error: "Payload is unreadable." }, { status: 400 });
  }

  const origin = req.nextUrl.origin;
  const sig = req.nextUrl.searchParams.get("sig");

  return Response.json(
    {
      name: `Mettle · ${p.rung} · ${p.track}`,
      symbol: "METTLE",
      description:
        `Attestation of a Proving Run on Mettle. The candidate sat a single-use ` +
        `assessment generated for this sitting alone, defended the submission under ` +
        `questioning, and scored ${(p.score * 100).toFixed(0)} of 100. ` +
        `The process trace behind this result hashes to ${p.traceDigest.slice(0, 16)}…`,
      image: `${origin}/attestation-card.svg`,
      external_url: `${origin}/verify?d=${d}${sig ? `&sig=${sig}` : ""}`,
      attributes: [
        { trait_type: "Track", value: p.track },
        { trait_type: "Rung", value: p.rung },
        { trait_type: "Score", value: Math.round(p.score * 100) },
        { trait_type: "Issued", value: p.issuedAt },
        { trait_type: "Seed", value: p.seed.slice(0, 16) },
        { trait_type: "Trace digest", value: p.traceDigest.slice(0, 16) },
      ],
      properties: {
        category: "image",
        candidate: p.candidate,
        cluster: "devnet",
        // Carried here as well as in the URI so a reader that only ever fetches
        // the metadata document still has everything needed to check the maths.
        issuerSignature: sig,
        canonical: canonicalise(p),
      },
    },
    { headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}
