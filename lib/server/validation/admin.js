import { z } from "zod";
import { emailSchema } from "./common.js";

export const adminLoginSchema = z.object({
  email: emailSchema.optional().default(""),
  password: z.string().min(1).max(200),
});

export const adminProfilePatchSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().default(""),
});

export const adminTeamInviteSchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  role: z.enum(["owner", "admin", "operator", "viewer"]).default("viewer"),
});

export const adminTeamPatchSchema = z.object({
  role: z.enum(["owner", "admin", "operator", "viewer"]).optional(),
  isActive: z.boolean().optional(),
}).refine((v) => v.role !== undefined || v.isActive !== undefined, { message: "no_updates" });

export const adminBookingStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "cancelled", "rejected"]),
  note: z.string().trim().max(1000).optional().default(""),
});

export const adminCatalogItemSchema = z.object({
  slug: z.string().trim().min(3).max(120),
  kind: z.enum(["room", "trip"]),
  active: z.boolean().optional(),
  price: z.number().min(0).max(100000).optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});
