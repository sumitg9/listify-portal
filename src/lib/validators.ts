import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name (at least 2 characters).").max(100),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().max(24).optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100),
  role: z.enum(["CUSTOMER", "OWNER"]).default("CUSTOMER"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const businessInputSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters.").max(140),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  categoryId: z.string().min(1, "Select a primary category."),
  subcategoryName: z.string().trim().max(80).optional().or(z.literal("")),
  cityId: z.string().min(1, "Select a city."),
  localityName: z.string().trim().max(100).optional().or(z.literal("")),
  addressLine: z.string().trim().max(300).optional().or(z.literal("")),
  postcode: z.string().trim().max(16).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  whatsapp: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid business email.").optional().or(z.literal("")),
  website: z
    .string()
    .trim()
    .url("Enter a valid website URL including https:// or http://.")
    .optional()
    .or(z.literal("")),
  openingHours: z.string().trim().max(200).optional().or(z.literal("")),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  servicesText: z.string().trim().max(1500).optional().or(z.literal("")),
  logoUrl: z.string().trim().url("Enter a valid logo image URL.").optional().or(z.literal("")),
});

export const claimSchema = z.object({
  businessId: z.string().min(1),
  proofContact: z.string().trim().min(4, "Provide a phone number, email, or document note for verification.").max(150),
  verificationNotes: z.string().trim().min(10, "Briefly describe your connection to this business.").max(1000),
});

export const reviewSchema = z.object({
  businessId: z.string().min(1),
  reviewerName: z.string().trim().min(2, "Enter your name.").max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  comment: z.string().trim().min(5, "Write at least a few words about your experience.").max(1500),
});

export const enquirySchema = z.object({
  businessId: z.string().min(1),
  senderName: z.string().trim().min(2, "Enter your name.").max(100),
  senderPhone: z.string().trim().min(7, "Enter a valid phone number.").max(25),
  senderEmail: z.string().trim().email("Enter a valid email address.").optional().or(z.literal("")),
  message: z.string().trim().min(5, "Describe what you are looking for.").max(1500),
});
