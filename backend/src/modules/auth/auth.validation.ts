import { z } from "zod";

const email = z
  .string()
  .email()
  .transform((value) => value.toLowerCase());
export const registerSchema = z.object({
  body: z
    .object({
      email,
      password: z.string().min(8).max(128),
      username: z.string().trim().min(2).max(80).optional(),
      name: z.string().trim().min(2).max(80).optional(),
    })
    .refine((value) => value.username || value.name, {
      message: "Username or name is required",
      path: ["username"],
    })
    .transform((value) => ({
      email: value.email,
      password: value.password,
      name: value.name || value.username!,
    })),
  params: z.object({}),
  query: z.object({}),
});
export const loginSchema = z.object({
  body: z.object({ email, password: z.string().min(1) }),
  params: z.object({}),
  query: z.object({}),
});
export const tokenSchema = z.object({
  body: z
    .object({
      token: z.string().min(20).optional(),
      refreshToken: z.string().min(20).optional(),
    })
    .refine(
      (value) => value.token || value.refreshToken,
      "A token is required",
    ),
  params: z.object({}),
  query: z.object({}),
});
export const forgotSchema = z.object({
  body: z.object({ email }),
  params: z.object({}),
  query: z.object({}),
});
export const resetSchema = z.object({
  body: z.object({
    token: z.string().min(20),
    password: z.string().min(8).max(128),
  }),
  params: z.object({}),
  query: z.object({}),
});
export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(128),
  }),
  params: z.object({}),
  query: z.object({}),
});
export const verifySchema = z.object({
  body: z.object({ token: z.string().min(20) }),
  params: z.object({}),
  query: z.object({}),
});
