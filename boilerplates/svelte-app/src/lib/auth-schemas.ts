import { z } from "zod";

export const emailSchema = z.string().min(1, "Enter your email.").email("Enter a valid email address.");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .regex(/[A-Z]/, "Use at least one uppercase letter.")
  .regex(/\d/, "Use at least one number.");

export const signUpSchema = z.object({
  name: z.string().min(1, "Enter your name."),
  email: emailSchema,
  password: passwordSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({ password: passwordSchema });

export const verifyEmailSchema = z.object({
  code: z.string().length(6, "Enter the six-digit code."),
});

export const passwordRules = [
  { label: "At least 8 characters", pattern: ".{8,}" },
  { label: "One uppercase letter", pattern: "[A-Z]" },
  { label: "One number", pattern: "\\d" },
];
