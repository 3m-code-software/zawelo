import { z } from "zod";
import { emailSchema } from "./common.js";

const passwordSchema = z.string().min(8, "password_too_short").max(72)
  .regex(/[A-Za-z]/, "password_letter_required")
  .regex(/[0-9]/, "password_number_required");

export const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: z.string().trim().min(6).max(30),
  country: z.string().trim().max(80).optional().default(""),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
  locale: z.enum(["ar","en","fr","de","es","it","ru","zh"]).default("ar"),
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  country: z.string().trim().max(80).optional().default(""),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  details: z.string().trim().max(2000).optional().default(""),
});
