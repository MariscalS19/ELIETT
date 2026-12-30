import { z } from "zod";

export const adminLoginSchema = z.object({
  password: z.string().trim().min(1, "Password is required"),
});

export type AdminLoginInnput = z.infer<typeof adminLoginSchema>;
