export type ApplyFieldType = "text" | "textarea" | "select" | "url";

export interface ApplyFormField {
  id: string;
  label: string;
  type: ApplyFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface ApplyConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  description: string;
  posterUrl: string;
  closedMessage: string;
  fields: ApplyFormField[];
}

export const DEFAULT_APPLY_FIELDS: ApplyFormField[] = [
  {
    id: "registerNumber",
    label: "Reg. / Roll No.",
    type: "text",
    placeholder: "e.g. 731124104001",
    required: false,
  },
  {
    id: "year",
    label: "Year of Study",
    type: "select",
    placeholder: "Select year",
    required: true,
    options: ["1st Year", "2nd Year", "3rd Year", "4th Year"],
  },
  {
    id: "department",
    label: "Department",
    type: "select",
    placeholder: "Select dept.",
    required: true,
    options: [
      "Computer Science & Engineering",
      "Information Technology",
      "Electronics & Communication Engineering",
      "Electrical & Electronics Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Computer Science & Data Science",
      "Other",
    ],
  },
  {
    id: "preferredTrack",
    label: "Preferred Role / Track",
    type: "select",
    placeholder: "Select track",
    required: true,
    options: [
      "Club Lead / Coordinator",
      "Tech Lead / Maintainer",
      "Events & Operations",
      "Design, Media & Docs",
      "Open to Any Core Role",
    ],
  },
  {
    id: "weeklyHours",
    label: "Weekly Time Commitment",
    type: "select",
    placeholder: "Select hours",
    required: true,
    options: ["2-4 hrs / week", "4-6 hrs / week", "6+ hrs / week"],
  },
  {
    id: "githubOrLinkedin",
    label: "GitHub / LinkedIn URL",
    type: "url",
    placeholder: "github.com/username",
    required: false,
  },
  {
    id: "skills",
    label: "Skills / Interests",
    type: "text",
    placeholder: "Linux, Git, Web, Events, Design...",
    required: false,
  },
  {
    id: "motivation",
    label: "Why do you want to join the core team?",
    type: "textarea",
    placeholder:
      "Tell us briefly what excites you about FOSS GCEE, any past events/projects you helped with, or one thing you'd like to run.",
    required: true,
  },
];

export const DEFAULT_APPLY_CONFIG: ApplyConfig = {
  enabled: false,
  title: "LEAD_FOSS_GCEE",
  subtitle: "Core Team & Handover Selection",
  description:
    "Interested in running workshops, maintaining club projects, and leading the next chapter of FOSS Club GCE Erode? Apply below.",
  posterUrl: "",
  closedMessage:
    "Core team & handover applications are currently closed. Follow our channels or check back when the next recruitment window opens.",
  fields: DEFAULT_APPLY_FIELDS,
};

const VALID_FIELD_TYPES: ApplyFieldType[] = ["text", "textarea", "select", "url"];

function normalizeField(raw: unknown, index: number): ApplyFormField | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const label = typeof obj.label === "string" ? obj.label.trim() : "";
  if (!label) return null;

  const rawId = typeof obj.id === "string" ? obj.id.trim() : "";
  const id = rawId || `question_${index + 1}`;
  const rawType = typeof obj.type === "string" ? (obj.type as ApplyFieldType) : "text";
  const type: ApplyFieldType = VALID_FIELD_TYPES.includes(rawType) ? rawType : "text";
  const placeholder = typeof obj.placeholder === "string" ? obj.placeholder : "";
  const required = typeof obj.required === "boolean" ? obj.required : false;

  let options: string[] | undefined;
  if (type === "select") {
    if (Array.isArray(obj.options)) {
      options = obj.options.map((o) => String(o).trim()).filter(Boolean);
    } else if (typeof obj.options === "string") {
      options = obj.options
        .split(/\r?\n|,/)
        .map((o) => o.trim())
        .filter(Boolean);
    } else {
      options = [];
    }
  }

  return {
    id,
    label,
    type,
    placeholder,
    required,
    ...(options !== undefined ? { options } : {}),
  };
}

export function normalizeApplyConfig(raw: unknown): ApplyConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  let fields: ApplyFormField[] = DEFAULT_APPLY_FIELDS;
  if (Array.isArray(obj.fields)) {
    fields = obj.fields
      .map((item, idx) => normalizeField(item, idx))
      .filter((item): item is ApplyFormField => item !== null);
  }

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_APPLY_CONFIG.enabled,
    title:
      typeof obj.title === "string" && obj.title.trim()
        ? obj.title
        : DEFAULT_APPLY_CONFIG.title,
    subtitle:
      typeof obj.subtitle === "string" && obj.subtitle.trim()
        ? obj.subtitle
        : DEFAULT_APPLY_CONFIG.subtitle,
    description:
      typeof obj.description === "string" && obj.description.trim()
        ? obj.description
        : DEFAULT_APPLY_CONFIG.description,
    posterUrl: typeof obj.posterUrl === "string" ? obj.posterUrl.trim() : "",
    closedMessage:
      typeof obj.closedMessage === "string" && obj.closedMessage.trim()
        ? obj.closedMessage
        : DEFAULT_APPLY_CONFIG.closedMessage,
    fields,
  };
}
