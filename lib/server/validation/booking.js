import { z } from "zod";
import { dateSchema, emailSchema, localeSchema, referenceSchema } from "./common.js";

const tripSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  date: dateSchema.optional().nullable(),
  persons: z.coerce.number().int().min(1).max(12).default(1),
});

export const bookingCreateSchema = z.object({
  kind: z.enum(["room", "trip"]).default("room"),
  slug: z.string().trim().max(200).optional().default(""),
  locale: localeSchema,
  guestName: z.string().trim().min(2).max(120),
  guestEmail: emailSchema,
  guestPhone: z.string().trim().min(6).max(30),
  countryCode: z.string().trim().max(6).optional().default(""),
  checkIn: dateSchema.optional().nullable(),
  checkOut: dateSchema.optional().nullable(),
  tripDate: dateSchema.optional().nullable(),
  adults: z.coerce.number().int().min(1).max(12).default(2),
  children: z.coerce.number().int().min(0).max(8).default(0),
  requests: z.string().trim().max(1000).optional().default(""),
  trips: z.array(tripSchema).max(8).default([]),
});

export const bookingLookupSchema = z.object({
  reference: referenceSchema,
  email: emailSchema,
});

export const availabilitySchema = z.object({
  room: z.string().trim().min(1).max(200),
});

export const bookingReceiptSchema = z.object({
  reference: referenceSchema,
  email: emailSchema,
  method: z.string().trim().min(2).max(60),
  amount: z.coerce.number().positive().max(100000),
  paymentReference: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(1000).optional().default(""),
});

export const adminPaymentSchema = z.object({
  status: z.enum(["approved", "rejected", "paid", "refunded", "failed"]),
  note: z.string().trim().max(1000).optional().default(""),
  paidAmount: z.coerce.number().min(0).max(100000).optional(),
  paymentId: z.string().trim().max(80).optional(),
});

export const adminNotifySchema = z.object({
  channel: z.enum(["email", "whatsapp", "telegram", "qr", "system"]),
  message: z.string().trim().max(800).optional().default(""),
});
