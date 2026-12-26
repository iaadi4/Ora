import { z } from "zod";

const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, { message: "Use at least 3 characters." })
      .max(30, { message: "Use 30 characters or fewer." }),
    email: z
      .string()
      .min(1, { message: "Enter your email address." })
      .email({ message: "That doesn't look like an email address." })
      .max(50, { message: "Use an email address under 50 characters." }),
    password: z
      .string()
      .min(6, { message: "Use at least 6 characters." })
      .max(30, { message: "Use 30 characters or fewer." }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The two passwords don't match.",
    path: ["confirmPassword"],
  });

export default signupSchema;
