export interface ApplyConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  description: string;
  posterUrl: string;
  closedMessage: string;
}

export const DEFAULT_APPLY_CONFIG: ApplyConfig = {
  enabled: false,
  title: "LEAD_FOSS_GCEE",
  subtitle: "Core Team & Handover Selection",
  description:
    "Interested in running workshops, maintaining club projects, and leading the next chapter of FOSS Club GCE Erode? Apply below.",
  posterUrl: "",
  closedMessage:
    "Core team & handover applications are currently closed. Follow our channels or check back when the next recruitment window opens.",
};

export function normalizeApplyConfig(raw: unknown): ApplyConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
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
  };
}
