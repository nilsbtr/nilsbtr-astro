import { z } from "zod";

import { nameSchema, newPasswordSchema } from "@/lib/auth/schemas";
import { usernameSchema } from "@/lib/auth/username";

export const signupSchema = z.object({
  username: usernameSchema,
  name: nameSchema,
  email: z.email("Please enter a valid email address."),
  password: newPasswordSchema,
});

export type SignupValues = z.infer<typeof signupSchema>;
