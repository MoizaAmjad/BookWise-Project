import { z } from "zod";

export const bookingDetailsSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const bookingRequestSchema = z.object({
  serviceId: z.string().uuid(),
  staffId: z.string().refine((value) => value === "ANY" || z.string().uuid().safeParse(value).success),
  startAt: z.string().datetime({ offset: true }),
}).merge(bookingDetailsSchema).strict();
