import { NextResponse } from "next/server";
import { createCoreApplication } from "@/services/application";
import { getSiteConfig } from "@/services/siteConfig";
import { normalizeApplyConfig } from "@/lib/applyConfig";
import { getClientIp, rateLimit } from "@/lib/rateLimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    const {
      name,
      email,
      phone,
      registerNumber,
      year,
      department,
      preferredTrack,
      githubOrLinkedin,
      skills,
      motivation,
      weeklyHours,
    } = body ?? {};

    if (!name || !email || !phone || !year || !department || !preferredTrack || !motivation || !weeklyHours) {
      return NextResponse.json(
        { success: false, error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const digitsOnly = String(phone).replace(/\D/g, "");
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    if (String(motivation).trim().length < 20) {
      return NextResponse.json(
        { success: false, error: "Please write at least a couple of sentences about why you want to join." },
        { status: 400 }
      );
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

    const created = await createCoreApplication({
      name: String(name),
      email: normalizedEmail,
      phone: String(phone),
      registerNumber: registerNumber ? String(registerNumber) : "",
      year: String(year),
      department: String(department),
      preferredTrack: String(preferredTrack),
      githubOrLinkedin: githubOrLinkedin ? String(githubOrLinkedin) : "",
      skills: skills ? String(skills) : "",
      motivation: String(motivation),
      weeklyHours: String(weeklyHours),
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
