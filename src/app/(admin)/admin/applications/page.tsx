"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  Download,
  Trash2,
  Mail,
  Phone,
  Link2,
  Loader2,
  UserPlus,
  CheckCircle2,
  Clock,
  Star,
  XCircle,
  MessageSquare,
} from "lucide-react";

type ApplicationStatus =
  | "pending"
  | "shortlisted"
  | "interviewed"
  | "selected"
  | "rejected";

interface CoreApplication {
  id: string;
  name: string;
  email: string;
  phone: string;
  registerNumber: string;
  year: string;
  department: string;
  preferredTrack: string;
  githubOrLinkedin: string;
  skills: string;
  motivation: string;
  weeklyHours: string;
  status: ApplicationStatus;
  testScore: number | null;
  adminNotes: string;
  createdAt: string;
}

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Pending",
    badgeClass: "bg-white/5 text-white/60 border-white/10",
  },
  shortlisted: {
    label: "Shortlisted",
    badgeClass: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  },
  interviewed: {
    label: "Interviewed",
    badgeClass: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  },
  selected: {
    label: "Selected",
    badgeClass: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  },
  rejected: {
    label: "Not Selected",
    badgeClass: "bg-red-500/10 text-red-300 border-red-500/20",
  },
};

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState<CoreApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applyEnabled, setApplyEnabled] = useState<boolean | null>(null);
  const [applyConfig, setApplyConfig] = useState<Record<string, unknown> | null>(null);
  const [togglingApply, setTogglingApply] = useState(false);
  const [toggleNotice, setToggleNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, configRes] = await Promise.all([
        fetch("/api/admin/applications"),
        fetch("/api/admin/site-config?section=apply").catch(() => null),
      ]);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load applications.");
      }
      if (configRes?.ok) {
        const configJson = await configRes.json().catch(() => null);
        if (configJson?.success && configJson.data) {
          setApplyConfig(configJson.data);
          if (typeof configJson.data.enabled === "boolean") {
            setApplyEnabled(configJson.data.enabled);
          }
        }
      }
      const list: CoreApplication[] = json.data || [];
      setApplications(list);

      const scores: Record<string, string> = {};
      const notes: Record<string, string> = {};
      list.forEach((item) => {
        scores[item.id] = item.testScore !== null ? String(item.testScore) : "";
        notes[item.id] = item.adminNotes || "";
      });
      setDraftScores(scores);
      setDraftNotes(notes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "all" && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.department.toLowerCase().includes(q) ||
        app.year.toLowerCase().includes(q) ||
        app.preferredTrack.toLowerCase().includes(q) ||
        app.registerNumber.toLowerCase().includes(q)
      );
    });
  }, [applications, search, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: applications.length,
      pending: applications.filter((a) => a.status === "pending").length,
      shortlisted: applications.filter((a) => a.status === "shortlisted").length,
      selected: applications.filter((a) => a.status === "selected").length,
    };
  }, [applications]);

  const updateApplication = async (
    id: string,
    payload: { status?: ApplicationStatus; testScore?: number | null; adminNotes?: string }
  ) => {
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Update failed.");
      }
      setApplications((prev) =>
        prev.map((item) => (item.id === id ? json.data : item))
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update application.");
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleApply = async () => {
    if (applyEnabled === null) return;
    setTogglingApply(true);
    setToggleNotice(null);
    try {
      const nextEnabled = !applyEnabled;
      const res = await fetch("/api/admin/site-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "apply",
          data: { ...(applyConfig || {}), enabled: nextEnabled },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to toggle /apply status.");
      }
      setApplyEnabled(nextEnabled);
      setApplyConfig((prev) => ({ ...(prev || {}), enabled: nextEnabled }));
      if (json.telegram) {
        setToggleNotice(`Form opened & Telegram alert sent to ${json.telegram.sent} chat(s).`);
      } else if (json.telegramError) {
        setToggleNotice(`Form opened, but Telegram alert failed: ${json.telegramError}`);
      } else if (!nextEnabled) {
        setToggleNotice("Form closed.");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update form status.");
    } finally {
      setTogglingApply(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete application from ${name}?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch("/api/admin/applications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Delete failed.");
      }
      setApplications((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete application.");
    } finally {
      setDeletingId(null);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Name",
      "Register Number",
      "Email",
      "Phone",
      "Year",
      "Department",
      "Preferred Track",
      "Weekly Hours",
      "Skills",
      "GitHub / LinkedIn",
      "Motivation",
      "Status",
      "Test Score",
      "Admin Notes",
      "Applied At",
    ];

    const rows = filtered.map((a) =>
      [
        a.name,
        a.registerNumber,
        a.email,
        a.phone,
        a.year,
        a.department,
        a.preferredTrack,
        a.weeklyHours,
        a.skills,
        a.githubOrLinkedin,
        a.motivation,
        a.status,
        a.testScore ?? "",
        a.adminNotes,
        new Date(a.createdAt).toLocaleString("en-IN"),
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fossgcee-core-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-pixel text-white text-xl sm:text-2xl">
            CORE_APPLICATIONS
          </h1>
          <p className="font-mono text-xs text-white/40 mt-1 flex flex-wrap items-center gap-2">
            <span>
              Junior applicants for handover &amp; core team selection (
              <a
                href="/apply"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                /apply
              </a>
              )
            </span>
            {applyEnabled !== null && (
              <button
                type="button"
                onClick={handleToggleApply}
                disabled={togglingApply}
                className={`px-2.5 py-0.5 rounded-full text-[10px] border font-bold cursor-pointer transition-all disabled:opacity-50 ${
                  applyEnabled
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                    : "bg-red-500/15 text-red-300 border-red-500/30 hover:bg-red-500/25"
                }`}
                title="Click to toggle /apply open or closed"
              >
                {togglingApply
                  ? "Updating..."
                  : applyEnabled
                  ? "FORM OPEN (Click to Close)"
                  : "FORM CLOSED (Click to Open)"}
              </button>
            )}
            <Link
              href="/admin/site-cms"
              className="text-white/60 hover:text-white underline"
            >
              Edit Poster in Site CMS
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white text-black font-mono text-xs font-bold hover:bg-white/90 transition-all disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({filtered.length})
          </button>
          <button
            onClick={fetchApplications}
            disabled={loading}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {toggleNotice && (
        <div className="p-3.5 rounded-2xl border border-sky-500/20 bg-sky-500/10 font-mono text-xs text-sky-200">
          {toggleNotice}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Applicants", value: counts.total, icon: UserPlus, color: "text-blue-400" },
          { label: "Pending Test", value: counts.pending, icon: Clock, color: "text-white/70" },
          { label: "Shortlisted", value: counts.shortlisted, icon: Star, color: "text-amber-400" },
          { label: "Selected", value: counts.selected, icon: CheckCircle2, color: "text-emerald-400" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-2xl border border-white/8 bg-white/[0.02] flex items-center justify-between"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/40">
                {stat.label}
              </p>
              <p className="font-pixel text-2xl text-white mt-1">
                {loading ? "—" : stat.value}
              </p>
            </div>
            <stat.icon className={`w-5 h-5 ${stat.color}`} />
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, roll no, dept, year, or track..."
            className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 font-mono text-xs text-white placeholder:text-white/30 focus:outline-none focus:ring-1 ring-white/20"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {["all", "pending", "shortlisted", "interviewed", "selected", "rejected"].map(
            (st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-2 rounded-xl font-mono text-[11px] border transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-white text-black border-white font-bold"
                    : "bg-white/[0.03] text-white/60 border-white/10 hover:text-white"
                }`}
              >
                {st === "all" ? "All" : STATUS_META[st as ApplicationStatus].label}
              </button>
            )
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-red-500/20 bg-red-500/10 flex items-center gap-3 font-mono text-xs text-red-300">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-16 flex items-center justify-center text-white/40 font-mono text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading applications...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-white/8 bg-white/[0.02] font-mono text-xs text-white/40">
          No applications match your filter yet. Share <span className="text-white">/apply</span> with juniors to collect responses.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const meta = STATUS_META[app.status];
            const isSaving = savingId === app.id;
            return (
              <div
                key={app.id}
                className="rounded-2xl border border-white/8 bg-white/[0.02] p-5 space-y-4"
              >
                {/* Top Row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-mono text-sm font-bold text-white">
                        {app.name}
                      </h3>
                      {app.registerNumber && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/60">
                          {app.registerNumber}
                        </span>
                      )}
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-white/50">
                      <a
                        href={`mailto:${app.email}`}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        <Mail className="w-3 h-3" /> {app.email}
                      </a>
                      <a
                        href={`tel:${app.phone}`}
                        className="inline-flex items-center gap-1 hover:text-emerald-400"
                      >
                        <Phone className="w-3 h-3" /> {app.phone}
                      </a>
                      {app.githubOrLinkedin && (
                        <a
                          href={normalizeUrl(app.githubOrLinkedin)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:underline"
                        >
                          <Link2 className="w-3 h-3" /> Profile
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {(app.year !== "N/A" || app.department !== "N/A") && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-white/70">
                          {[app.year, app.department].filter((v) => v && v !== "N/A").join(" · ")}
                        </span>
                      )}
                      {app.preferredTrack !== "N/A" && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-300">
                          {app.preferredTrack}
                        </span>
                      )}
                      {app.weeklyHours !== "N/A" && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-white/60">
                          {app.weeklyHours}
                        </span>
                      )}
                      {app.skills && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-cyan-300">
                          {app.skills}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={app.status}
                      disabled={isSaving}
                      onChange={(e) =>
                        updateApplication(app.id, {
                          status: e.target.value as ApplicationStatus,
                        })
                      }
                      className="bg-[#0f0f0f] border border-white/15 rounded-xl px-3 py-1.5 font-mono text-xs text-white focus:outline-none cursor-pointer"
                    >
                      <option value="pending">Pending</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="interviewed">Interviewed</option>
                      <option value="selected">Selected</option>
                      <option value="rejected">Not Selected</option>
                    </select>

                    <button
                      onClick={() => handleDelete(app.id, app.name)}
                      disabled={deletingId === app.id}
                      title="Delete application"
                      className="p-2 rounded-xl text-red-400/60 hover:text-red-400 hover:bg-red-500/10 border border-white/10 transition-all cursor-pointer"
                    >
                      {deletingId === app.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Motivation */}
                <div className="p-3.5 rounded-xl bg-black/30 border border-white/5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-white/35 mb-1">
                    Motivation &amp; Experience
                  </p>
                  <p className="font-mono text-xs text-white/80 whitespace-pre-wrap leading-relaxed">
                    {app.motivation}
                  </p>
                </div>

                {/* Test Score & Notes */}
                <div className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto] gap-3 items-end pt-1">
                  <div className="space-y-1">
                    <label className="font-mono text-[10px] text-white/40 uppercase tracking-wider">
                      Test Score (/50 or 100)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draftScores[app.id] ?? ""}
                      onChange={(e) =>
                        setDraftScores((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="e.g. 42"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 font-mono text-xs text-white focus:outline-none focus:ring-1 ring-white/20"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-mono text-[10px] text-white/40 uppercase tracking-wider flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" /> Evaluation Notes
                    </label>
                    <input
                      type="text"
                      value={draftNotes[app.id] ?? ""}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="Notes from pen & paper test or interview..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 font-mono text-xs text-white focus:outline-none focus:ring-1 ring-white/20"
                    />
                  </div>

                  <button
                    onClick={() =>
                      updateApplication(app.id, {
                        testScore:
                          draftScores[app.id] === ""
                            ? null
                            : Number(draftScores[app.id]),
                        adminNotes: draftNotes[app.id] ?? "",
                      })
                    }
                    disabled={isSaving}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-mono text-xs text-white transition-all disabled:opacity-40 cursor-pointer"
                  >
                    {isSaving ? "Saving..." : "Save Eval"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
