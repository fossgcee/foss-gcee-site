import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import {
  ApplicationStatus,
  deleteCoreApplication,
  getCoreApplications,
  updateCoreApplication,
} from "@/services/application";

export const dynamic = "force-dynamic";

const VALID_STATUSES: ApplicationStatus[] = [
  "pending",
  "shortlisted",
  "interviewed",
  "selected",
  "rejected",
];

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (auth) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";
    const search = searchParams.get("search") || "";

    const data = await getCoreApplications({ status, search });
    return NextResponse.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error: unknown) {
    console.error("Fetch Core Applications Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load applications." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (auth) return auth;

  try {
    const body = await request.json();
    const { id, status, testScore, adminNotes } = body ?? {};

    if (!id || typeof id !== "string") {
      return NextResponse.json({ success: false, error: "ID is required." }, { status: 400 });
    }

    const updates: {
      status?: ApplicationStatus;
      testScore?: number | null;
      adminNotes?: string;
    } = {};

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return NextResponse.json({ success: false, error: "Invalid status value." }, { status: 400 });
      }
      updates.status = status;
    }

    if (testScore !== undefined) {
      if (testScore === null || testScore === "") {
        updates.testScore = null;
      } else {
        const parsed = Number(testScore);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
          return NextResponse.json(
            { success: false, error: "Test score must be an integer between 0 and 100." },
            { status: 400 }
          );
        }
        updates.testScore = parsed;
      }
    }

    if (adminNotes !== undefined) {
      updates.adminNotes = String(adminNotes);
    }

    const updated = await updateCoreApplication(id, updates);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Application not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    console.error("Update Core Application Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update application." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (auth) return auth;

  try {
    const body = await request.json();
    const { id } = body ?? {};
    if (!id || typeof id !== "string") {
      return NextResponse.json({ success: false, error: "ID is required." }, { status: 400 });
    }

    await deleteCoreApplication(id);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete Core Application Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete application." },
      { status: 500 }
    );
  }
}
