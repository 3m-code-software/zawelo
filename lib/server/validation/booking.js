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
