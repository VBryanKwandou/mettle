import { NextRequest } from "next/server";
import { listAttestations, issuerAddress, CLUSTER } from "@/lib/solana-server";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * What a wallet actually holds. Convenience only: the same list can be built
 * from any RPC node with a program-account query, which is why this endpoint
 * going away would cost a candidate nothing.
 */
export async function GET(req: NextRequest) {
  const wallet = req.nextUrl.searchParams.get("wallet")?.trim();
  if (!wallet) {
    return Response.json({ error: "Supply a wallet address." }, { status: 400 });
  }

  try {
    const held = await listAttestations(wallet);
    return Response.json({
      cluster: CLUSTER,
      issuer: issuerAddress(),
      wallet,
      count: held.length,
      attestations: held,
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "The cluster did not answer the ownership query.",
      },
      { status: 502 },
    );
  }
}
