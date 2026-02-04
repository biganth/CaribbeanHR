import { NextResponse } from "next/server";
import { checkExpiringDocuments } from "@/features/documents/actions/expiration-alerts";

/**
 * API Route: POST /api/cron/document-expiration
 *
 * Triggers a batch check for expiring documents. Designed to be called by
 * an external cron scheduler (e.g., Vercel Cron, pg_cron, or manual trigger).
 *
 * Requires CRON_SECRET header for authentication.
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    // The checkExpiringDocuments action requires auth context,
    // so for cron usage, call it via the server action directly.
    // The cron job should be configured with a service account.
    const result = await checkExpiringDocuments({ dryRun: false });

    return NextResponse.json({
      success: result.success,
      data: result.success ? result.data : null,
      error: result.success ? null : result.error,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  // GET can be used for dry-run/status check
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await checkExpiringDocuments({ dryRun: true });

    return NextResponse.json({
      success: result.success,
      data: result.success ? result.data : null,
      error: result.success ? null : result.error,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
