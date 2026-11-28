import { z } from "zod";

export const localeSchema = z.enum(["ar", "en", "fr", "de", "es", "it", "ru", "zh"]).default("ar");
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "invalid_date");
export const emailSchema = z.string().trim().toLowerCase().email("invalid_email");
export const referenceSchema = z.string().trim().toUpperCase().regex(/^ZW-[A-Z0-9]+$/, "invalid_reference");

export function zodError(error) {
  return {
    error: "invalid_input",
    issues: error.issues?.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) || [],
  };
}
