import { NextResponse } from "next/server";
import { createCoreApplication } from "@/services/application";
import { getSiteConfig } from "@/services/siteConfig";
import { normalizeApplyConfig } from "@/lib/applyConfig";
import { getClientIp, rateLimit } from "@/lib/rateLimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BUILTIN_FIELD_IDS = new Set([
  "registerNumber",
  "year",
  "department",
  "preferredTrack",
  "weeklyHours",
  "githubOrLinkedin",
  "skills",
  "motivation",
]);

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong.";
};

export async function POST(request: Request) {
  try {
    const applyConfig = normalizeApplyConfig(await getSiteConfig("apply"));
    if (!applyConfig.enabled) {
      return NextResponse.json(
        { success: false, error: applyConfig.closedMessage },
        { status: 403 }
      );
    }

    const ip = getClientIp(request);
    const ipLimit = await rateLimit(`apply:ip:${ip}`, 5, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many submissions. Please try again in a few minutes." },
        {
          status: 429,
          headers: { "Retry-After": Math.ceil((ipLimit.reset - Date.now()) / 1000).toString() },
        }
      );
    }

    const body = await request.json();
    const rawBody = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const name = typeof rawBody.name === "string" ? rawBody.name.trim() : "";
    const email = typeof rawBody.email === "string" ? rawBody.email.trim() : "";
    const phone = typeof rawBody.phone === "string" ? rawBody.phone.trim() : "";

    if (!name || !email || !phone) {
      return NextResponse.json(
        { success: false, error: "Name, email, and phone number are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    const rawAnswers =
      rawBody.answers && typeof rawBody.answers === "object"
        ? (rawBody.answers as Record<string, unknown>)
        : {};

    const answerMap: Record<string, string> = {};
    for (const field of applyConfig.fields) {
      const candidate =
        rawAnswers[field.id] !== undefined ? rawAnswers[field.id] : rawBody[field.id];
      const value = typeof candidate === "string" ? candidate.trim() : "";

      if (field.required && !value) {
        return NextResponse.json(
          { success: false, error: `Please fill in "${field.label}".` },
          { status: 400 }
        );
      }

      if (field.type === "select" && value && field.options?.length) {
        if (!field.options.includes(value)) {
          return NextResponse.json(
            { success: false, error: `Invalid selection for "${field.label}".` },
            { status: 400 }
          );
        }
      }

      answerMap[field.id] = value;
    }

    const emailLimit = await rateLimit(`apply:email:${normalizedEmail}`, 3, 10 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many attempts for this email. Please wait a bit." },
        {
          status: 429,
          headers: { "Retry-After": Math.ceil((emailLimit.reset - Date.now()) / 1000).toString() },
        }
      );
    }

    // Pack any custom CMS-added questions into the motivation text so no extra DB columns are required
    const customLines = applyConfig.fields
      .filter((f) => !BUILTIN_FIELD_IDS.has(f.id))
      .map((f) => ({ label: f.label, value: answerMap[f.id] || "" }))
      .filter((item) => item.value.length > 0)
      .map((item) => `• ${item.label}: ${item.value}`);

    const baseMotivation = answerMap.motivation || "";
    const combinedMotivation =
      customLines.length > 0
        ? [
            baseMotivation,
            `${baseMotivation ? "\n" : ""}[Additional Responses]\n${customLines.join("\n")}`,
          ]
            .filter(Boolean)
            .join("\n")
        : baseMotivation || "—";

    const created = await createCoreApplication({
      name,
      email: normalizedEmail,
      phone,
      registerNumber: answerMap.registerNumber || "",
      year: answerMap.year || "N/A",
      department: answerMap.department || "N/A",
      preferredTrack: answerMap.preferredTrack || "N/A",
      githubOrLinkedin: answerMap.githubOrLinkedin || "",
      skills: answerMap.skills || "",
      motivation: combinedMotivation,
      weeklyHours: answerMap.weeklyHours || "N/A",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Application submitted! Watch your email/WhatsApp for the selection test schedule.",
        data: created,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = getErrorMessage(error);
    const isDuplicate = message.toLowerCase().includes("already been submitted");
    if (!isDuplicate) {
      console.error("Core application submission error:", error);
    }
    return NextResponse.json(
      { success: false, error: message },
      { status: isDuplicate ? 409 : 500 }
    );
  }
}
