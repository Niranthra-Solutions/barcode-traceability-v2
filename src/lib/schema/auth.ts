import { z } from "zod";

export const LoginSchema = z.object({
  email: z
    .string({ required_error: "E-mail should not be empty" })
    .email()
    .toLowerCase(),
  password: z
    .string({ required_error: "Passsword Should not be empty" })
    .min(8, "Password atleast contain 8 Letters")
    .max(256),
});

export const ResetPasswordSchema = z
  .object({
    email: z
    .string({ required_error: "E-mail should not be empty" })
    .email()
    .toLowerCase(),
    confirmPassword: z
      .string({ required_error: "Passsword Should not be empty" })
      .min(8, "Password atleast contain 8 Letters")
      .max(256),
    password: z
      .string({ required_error: "Passsword Should not be empty" })
      .min(8, "Password atleast contain 8 Letters")
      .max(256),
  })
  .superRefine(({ confirmPassword, password }, ctx) => {
    if (confirmPassword !== password) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "The passwords did not match",
      });
    }
  });
