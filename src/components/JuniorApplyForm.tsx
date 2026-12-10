"use client";

import { useState } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  Phone,
  Hash,
  GraduationCap,
  BookOpen,
  Briefcase,
  Link2,
  Wrench,
  Clock,
  ArrowRight,
  Loader2,
  CheckCircle2,
  ClipboardList,
  Lock,
} from "lucide-react";
import type { ApplyConfig } from "@/lib/applyConfig";

const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Information Technology",
  "Electronics & Communication Engineering",
  "Electrical & Electronics Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Computer Science & Data Science",
  "Other",
];

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

const TRACKS = [
  "Club Lead / Coordinator",
  "Tech Lead / Maintainer",
  "Events & Operations",
  "Design, Media & Docs",
  "Open to Any Core Role",
];

const WEEKLY_HOURS = ["2-4 hrs / week", "4-6 hrs / week", "6+ hrs / week"];

interface ApplyFormState {
  name: string;
  email: string;
  phone: string;
  registerNumber: string;
  year: string;
  department: string;
  preferredTrack: string;
  githubOrLinkedin: string;
  skills: string;
  weeklyHours: string;
  motivation: string;
}

const INITIAL_FORM: ApplyFormState = {
  name: "",
  email: "",
  phone: "+91 ",
  registerNumber: "",
  year: "",
  department: "",
  preferredTrack: "",
  githubOrLinkedin: "",
  skills: "",
  weeklyHours: "",
  motivation: "",
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong.";
};

export default function JuniorApplyForm({ config }: { config: ApplyConfig }) {
  const [form, setForm] = useState<ApplyFormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!config.enabled) {
    return (
      <section className="min-h-screen pt-32 pb-24 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full text-center space-y-6 rounded-3xl p-8 border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
          <div className="w-16 h-16 rounded-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-black/60 dark:text-white/60" />
          </div>
          <div className="space-y-2">
            <p className="font-mono text-[10px] text-black/40 dark:text-white/35 tracking-[0.3em] uppercase">
              {config.subtitle}
            </p>
            <h1 className="text-xl sm:text-2xl font-pixel text-black dark:text-white leading-snug">
              APPLICATIONS CLOSED
            </h1>
            <p className="font-mono text-xs sm:text-sm text-black/60 dark:text-white/50 leading-relaxed pt-2">
              {config.closedMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black font-mono text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              Back to Home
            </Link>
            <Link
              href="/events"
              className="px-5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 font-mono text-xs text-black/75 dark:text-white/75 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              Browse Events
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit application.");
      }
      setSubmitted(true);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <section className="min-h-screen pt-32 pb-24 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full text-center space-y-8">
          <div className="w-24 h-24 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 dark:text-emerald-400" />
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-pixel text-black dark:text-white mb-3">
              APPLICATION_LOGGED
            </h2>
            <p className="font-mono text-sm text-black/60 dark:text-white/50 leading-relaxed">
              Thanks for stepping up,{" "}
              <span className="text-black dark:text-white font-semibold">
                {form.name.split(" ")[0]}
              </span>
              ! Your details are recorded for the FOSS GCEE Core &amp; Handover selection.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] space-y-3 text-left">
            {[
              ["Name", form.name],
              ["Year / Dept", `${form.year} · ${form.department}`],
              ["Track", form.preferredTrack],
              ["Availability", form.weeklyHours],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between gap-4 font-mono text-xs">
                <span className="text-black/50 dark:text-white/40 shrink-0">{label}</span>
                <span className="text-black dark:text-white text-right">{val}</span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] text-left font-mono text-xs text-black/60 dark:text-white/50 space-y-1.5">
            <p className="text-black dark:text-white font-semibold">Next Steps:</p>
            <p>1. We will notify all applicants with the date &amp; hall for the 45-min Pen &amp; Paper test.</p>
            <p>2. Shortlisted candidates will be invited for a short live interview.</p>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-mono text-xs text-black/60 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors"
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen pt-32 pb-24 px-4 flex items-start justify-center">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="mb-8 space-y-2 text-center">
          <p className="font-mono text-[10px] text-black/40 dark:text-white/30 tracking-[0.3em] uppercase">
            {config.subtitle}
          </p>
          <h1 className="text-[1.25rem] sm:text-3xl font-pixel text-black dark:text-white leading-tight">
            {config.title}
          </h1>
          <p className="font-mono text-xs text-black/55 dark:text-white/45 max-w-lg mx-auto leading-relaxed">
            {config.description}
          </p>
        </div>

        {/* Recruitment Poster */}
        {config.posterUrl && (
          <div className="mb-6 rounded-3xl overflow-hidden border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.02]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={config.posterUrl}
              alt={config.title || "Recruitment Poster"}
              className="w-full h-auto max-h-[560px] object-contain mx-auto"
            />
          </div>
        )}

        {/* Selection Process Strip */}
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { step: "01", title: "Apply Here", desc: "Submit your details & preferred role" },
            { step: "02", title: "Pen & Paper Test", desc: "45-min offline screening (no devices)" },
            { step: "03", title: "Live Interview", desc: "Short 1-on-1 with current core team" },
          ].map((item) => (
            <div
              key={item.step}
              className="p-3.5 rounded-2xl border border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="font-pixel text-[10px] text-emerald-600 dark:text-emerald-400">
                  {item.step}
                </span>
                <span className="font-mono text-xs font-semibold text-black dark:text-white">
                  {item.title}
                </span>
              </div>
              <p className="font-mono text-[10px] text-black/50 dark:text-white/40">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Form Card */}
        <div className="rounded-3xl p-6 sm:p-8 border border-black/8 dark:border-white/7 bg-black/[0.02] dark:bg-white/[0.02]">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Full Name *
                </label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25" />
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    disabled={loading}
                    className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20"
                  />
                </div>
              </div>

              {/* Roll / Register Number */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Reg. / Roll No. (Optional)
                </label>
                <div className="relative group">
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25" />
                  <input
                    type="text"
                    value={form.registerNumber}
                    onChange={(e) => setForm({ ...form, registerNumber: e.target.value })}
                    placeholder="e.g. 731124104001"
                    disabled={loading}
                    className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Email */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25" />
                  <input
                    required
                    type="email"
                    inputMode="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@gmail.com"
                    disabled={loading}
                    className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20"
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  WhatsApp / Phone *
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25" />
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9876543210"
                    disabled={loading}
                    className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Year */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Year of Study *
                </label>
                <div className="relative">
                  <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25 z-10" />
                  <select
                    required
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    disabled={loading}
                    className="w-full bg-white dark:bg-[#0f0f0f] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-8 font-mono text-sm text-black dark:text-white focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20 appearance-none cursor-pointer"
                  >
                    <option value="" disabled>Select year</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/30">▾</span>
                </div>
              </div>

              {/* Department */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Department *
                </label>
                <div className="relative">
                  <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25 z-10" />
                  <select
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    disabled={loading}
                    className="w-full bg-white dark:bg-[#0f0f0f] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-8 font-mono text-sm text-black dark:text-white focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20 appearance-none cursor-pointer"
                  >
                    <option value="" disabled>Select dept.</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/30">▾</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Preferred Track */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Preferred Role / Track *
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25 z-10" />
                  <select
                    required
                    value={form.preferredTrack}
                    onChange={(e) => setForm({ ...form, preferredTrack: e.target.value })}
                    disabled={loading}
                    className="w-full bg-white dark:bg-[#0f0f0f] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-8 font-mono text-sm text-black dark:text-white focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20 appearance-none cursor-pointer"
                  >
                    <option value="" disabled>Select track</option>
                    {TRACKS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/30">▾</span>
                </div>
              </div>

              {/* Weekly Hours */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Weekly Time Commitment *
                </label>
                <div className="relative">
                  <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25 z-10" />
                  <select
                    required
                    value={form.weeklyHours}
                    onChange={(e) => setForm({ ...form, weeklyHours: e.target.value })}
                    disabled={loading}
                    className="w-full bg-white dark:bg-[#0f0f0f] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-8 font-mono text-sm text-black dark:text-white focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20 appearance-none cursor-pointer"
                  >
                    <option value="" disabled>Select hours</option>
                    {WEEKLY_HOURS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/30">▾</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* GitHub / LinkedIn */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  GitHub / LinkedIn URL (Optional)
                </label>
                <div className="relative">
                  <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25" />
                  <input
                    type="text"
                    value={form.githubOrLinkedin}
                    onChange={(e) => setForm({ ...form, githubOrLinkedin: e.target.value })}
                    placeholder="github.com/username"
                    disabled={loading}
                    className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20"
                  />
                </div>
              </div>

              {/* Skills */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest">
                  Skills / Interests (Optional)
                </label>
                <div className="relative">
                  <Wrench className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/25" />
                  <input
                    type="text"
                    value={form.skills}
                    onChange={(e) => setForm({ ...form, skills: e.target.value })}
                    placeholder="Linux, Git, Web, Events, Design..."
                    disabled={loading}
                    className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl py-3.5 pl-11 pr-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20"
                  />
                </div>
              </div>
            </div>

            {/* Motivation */}
            <div className="space-y-2">
              <label className="font-mono text-[10px] text-black/50 dark:text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5" />
                Why do you want to join the core team? *
              </label>
              <textarea
                required
                rows={4}
                minLength={20}
                value={form.motivation}
                onChange={(e) => setForm({ ...form, motivation: e.target.value })}
                placeholder="Tell us briefly what excites you about FOSS GCEE, any past events/projects you helped with, or one thing you'd like to run."
                disabled={loading}
                className="w-full bg-black/[0.04] dark:bg-white/[0.03] border border-black/10 dark:border-white/8 rounded-xl p-4 font-mono text-sm text-black dark:text-white placeholder:text-black/30 dark:placeholder:text-white/20 focus:outline-none focus:ring-1 ring-black/20 dark:ring-white/20 resize-y"
              />
            </div>

            {error && (
              <div className="flex gap-3 items-start p-4 rounded-xl border border-red-500/20 bg-red-500/10">
                <span className="text-red-600 dark:text-red-400 font-mono text-xs leading-relaxed">
                  {error}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-2xl bg-black dark:bg-white text-white dark:text-black font-pixel text-[11px] flex items-center justify-center gap-3 hover:scale-[1.01] active:scale-[0.99] transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  SUBMIT APPLICATION <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
