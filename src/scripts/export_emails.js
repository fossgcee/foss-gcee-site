const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: ".env.local" });
const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function exportAll() {
  const exportDir = path.join(process.cwd(), "exports");
  const eventsDir = path.join(exportDir, "by_event");
  if (!fs.existsSync(exportDir)) fs.mkdirSync(exportDir, { recursive: true });
  if (!fs.existsSync(eventsDir)) fs.mkdirSync(eventsDir, { recursive: true });

  const { data: members, error: mErr } = await supabase.from("registrations").select("*");
  if (mErr) console.error("Members error:", mErr);

  const { data: events, error: evErr } = await supabase.from("events").select("*");
  if (evErr) console.error("Events error:", evErr);

  const { data: eventRegs, error: rErr } = await supabase.from("event_registrations").select("*");
  if (rErr) console.error("Event regs error:", rErr);

  const { data: feedbacks, error: fErr } = await supabase.from("feedbacks").select("*");
  if (fErr) console.error("Feedbacks error:", fErr);

  const eventMap = {};
  for (const ev of (events || [])) {
    eventMap[ev.id] = ev;
  }

  // Master contact dictionary keyed by lowercase email
  const master = {};

  // 1. Registered Members
  const memberEmails = new Set();
  for (const m of (members || [])) {
    const email = (m.email || "").trim().toLowerCase();
    if (!email) continue;
    memberEmails.add(email);
    if (!master[email]) {
      master[email] = {
        email,
        name: m.name || "",
        phone: m.phone || "",
        college: "Government College of Engineering, Erode",
        department: m.department || "",
        year: m.year || "",
        sources: new Set(),
      };
    }
    master[email].sources.add(`Club Member (${m.role || "Member"}${m.otp_verified ? ", Verified" : ", Pending"})`);
  }

  // 2. Event Registrations
  const eventParticipantEmails = new Set();
  const eventEmailGroups = {};
  for (const r of (eventRegs || [])) {
    const email = (r.email || "").trim().toLowerCase();
    if (!email) continue;
    eventParticipantEmails.add(email);
    const evTitle = eventMap[r.event_id]?.title || r.event_id;
    if (!eventEmailGroups[evTitle]) eventEmailGroups[evTitle] = new Set();
    eventEmailGroups[evTitle].add(email);

    if (!master[email]) {
      master[email] = {
        email,
        name: r.name || "",
        phone: r.mobile || "",
        college: r.college || "",
        department: r.department || "",
        year: r.year || "",
        sources: new Set(),
      };
    } else {
      if (!master[email].name && r.name) master[email].name = r.name;
      if (!master[email].phone && r.mobile) master[email].phone = r.mobile;
      if (!master[email].college && r.college) master[email].college = r.college;
      if (!master[email].department && r.department) master[email].department = r.department;
      if (!master[email].year && r.year) master[email].year = r.year;
    }
    master[email].sources.add(`Attendee: ${evTitle}`);
  }

  // 3. Feedback Submissions
  const feedbackEmails = new Set();
  for (const f of (feedbacks || [])) {
    const email = (f.email || "").trim().toLowerCase();
    if (!email) continue;
    feedbackEmails.add(email);
    if (master[email]) {
      master[email].sources.add(`Feedback: ${f.event_name}`);
    } else {
      master[email] = {
        email,
        name: f.name || "",
        phone: "",
        college: "",
        department: f.department || "",
        year: f.year || "",
        sources: new Set([`Feedback: ${f.event_name}`]),
      };
    }
  }

  const allEmails = Object.keys(master).sort();

  // 1. Write all_unique_emails.txt
  fs.writeFileSync(path.join(exportDir, "all_unique_emails.txt"), allEmails.join("\n") + "\n");

  // 2. Write registered_members_emails.txt
  const sortedMemberEmails = Array.from(memberEmails).sort();
  fs.writeFileSync(path.join(exportDir, "registered_members_emails.txt"), sortedMemberEmails.join("\n") + "\n");

  // 3. Write event_participants_emails.txt
  const sortedEventEmails = Array.from(eventParticipantEmails).sort();
  fs.writeFileSync(path.join(exportDir, "event_participants_emails.txt"), sortedEventEmails.join("\n") + "\n");

  // 4. Write per-event email lists
  for (const [evTitle, emailsSet] of Object.entries(eventEmailGroups)) {
    const safeName = evTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") + ".txt";
    fs.writeFileSync(path.join(eventsDir, safeName), Array.from(emailsSet).sort().join("\n") + "\n");
  }

  // 5. Write master CSV with full contact metadata
  const escapeCsv = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
  const csvHeaders = ["Email", "Name", "Phone", "College", "Department", "Year", "Sources"];
  const csvRows = [csvHeaders.map(escapeCsv).join(",")];

  for (const email of allEmails) {
    const item = master[email];
    csvRows.push([
      item.email,
      item.name,
      item.phone,
      item.college,
      item.department,
      item.year,
      Array.from(item.sources).join("; ")
    ].map(escapeCsv).join(","));
  }
  fs.writeFileSync(path.join(exportDir, "all_contacts_master.csv"), csvRows.join("\n") + "\n");

  console.log("Export summary:");
  console.log(`- Total unique emails across database: ${allEmails.length}`);
  console.log(`- Registered club members: ${sortedMemberEmails.length}`);
  console.log(`- Unique event attendees: ${sortedEventEmails.length}`);
  console.log(`- Total event registrations recorded: ${(eventRegs || []).length}`);
  console.log(`- Export folder: ${exportDir}`);
}

exportAll().catch(err => {
  console.error("Fatal export error:", err);
  process.exit(1);
});
