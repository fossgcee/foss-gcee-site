import { supabase } from "@/lib/supabase";

export type ApplicationStatus =
  | "pending"
  | "shortlisted"
  | "interviewed"
  | "selected"
  | "rejected";

export interface CoreApplicationInput {
  name: string;
  email: string;
  phone: string;
  registerNumber?: string;
  year: string;
  department: string;
  preferredTrack: string;
  githubOrLinkedin?: string;
  skills?: string;
  motivation: string;
  weeklyHours: string;
}

export interface CoreApplicationRecord {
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
  updatedAt: string;
}

interface CoreApplicationRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  register_number: string | null;
  year: string;
  department: string;
  preferred_track: string;
  github_or_linkedin: string | null;
  skills: string | null;
  motivation: string;
  weekly_hours: string;
  status: ApplicationStatus;
  test_score: number | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

function mapApplicationRow(row: CoreApplicationRow): CoreApplicationRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    registerNumber: row.register_number || "",
    year: row.year,
    department: row.department,
    preferredTrack: row.preferred_track,
    githubOrLinkedin: row.github_or_linkedin || "",
    skills: row.skills || "",
    motivation: row.motivation,
    weeklyHours: row.weekly_hours,
    status: row.status,
    testScore: row.test_score,
    adminNotes: row.admin_notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createCoreApplication(input: CoreApplicationInput): Promise<CoreApplicationRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedPhone = input.phone.replace(/\s+/g, "").trim();

  const { data: existingByEmail, error: emailErr } = await supabase
    .from("core_applications")
    .select("id")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (emailErr) throw emailErr;
  if (existingByEmail) {
    throw new Error("An application with this email has already been submitted.");
  }

  const { data: existingByPhone, error: phoneErr } = await supabase
    .from("core_applications")
    .select("id")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (phoneErr) throw phoneErr;
  if (existingByPhone) {
    throw new Error("An application with this phone number has already been submitted.");
  }

  const { data, error } = await supabase
    .from("core_applications")
    .insert({
      name: input.name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      register_number: (input.registerNumber || "").trim(),
      year: input.year.trim(),
      department: input.department.trim(),
      preferred_track: input.preferredTrack.trim(),
      github_or_linkedin: (input.githubOrLinkedin || "").trim(),
      skills: (input.skills || "").trim(),
      motivation: input.motivation.trim(),
      weekly_hours: input.weeklyHours.trim(),
      status: "pending",
    })
    .select()
    .single();

  if (error) throw error;
  return mapApplicationRow(data as CoreApplicationRow);
}

export async function getCoreApplications(filters?: {
  status?: string;
  search?: string;
}): Promise<CoreApplicationRecord[]> {
  let query = supabase.from("core_applications").select("*");

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters?.search) {
    const s = `%${filters.search}%`;
    query = query.or(
      `name.ilike.${s},email.ilike.${s},department.ilike.${s},year.ilike.${s},preferred_track.ilike.${s},register_number.ilike.${s}`
    );
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;

  return ((data || []) as CoreApplicationRow[]).map(mapApplicationRow);
}

export async function updateCoreApplication(
  id: string,
  updates: {
    status?: ApplicationStatus;
    testScore?: number | null;
    adminNotes?: string;
  }
): Promise<CoreApplicationRecord | null> {
  const mapped: Record<string, unknown> = {};
  if (updates.status !== undefined) mapped.status = updates.status;
  if (updates.testScore !== undefined) mapped.test_score = updates.testScore;
  if (updates.adminNotes !== undefined) mapped.admin_notes = updates.adminNotes;

  const { data, error } = await supabase
    .from("core_applications")
    .update(mapped)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) throw error;
  return data ? mapApplicationRow(data as CoreApplicationRow) : null;
}

export async function deleteCoreApplication(id: string): Promise<void> {
  const { error } = await supabase.from("core_applications").delete().eq("id", id);
  if (error) throw error;
}
