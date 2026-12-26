import { z } from "zod";

const loginSchema = z.object({
  email: z
    .string()
    .min(1, { message: "Enter your email address." })
    .email({ message: "That doesn't look like an email address." })
    .max(50, { message: "Use an email address under 50 characters." }),
  password: z
    .string()
    .min(1, { message: "Enter your password." })
    .min(6, { message: "Passwords are at least 6 characters." })
    .max(50, { message: "Passwords are at most 50 characters." }),
});

export default loginSchema;
