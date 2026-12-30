"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { adoptCart } from "@/lib/cart";
import { firstError, type FormState } from "@/lib/form";
import { requireUser } from "@/lib/session";
import { allowed, TOO_MANY } from "@/lib/throttle";

const email = z.email("Enter a valid email address").max(200);
const password = z.string().min(10, "Use at least 10 characters").max(128);
const name = z.string().trim().min(1, "Enter your name").max(100);

/** Runs a login step and turns its known refusals into a message. */
async function attempt<T>(step: () => Promise<T>, fallback: string): Promise<{ value: T } | { error: string }> {
  try {
    return { value: await step() };
  } catch (error) {
    if (!(error instanceof APIError)) throw error;
    const code = error.body?.code;
    if (code === "EMAIL_NOT_VERIFIED") return { error: "Confirm your email address first. We have sent you a new link." };
    if (error.status === "FORBIDDEN" && error.body?.message) return { error: error.body.message };
    return { error: fallback };
  }
}

async function enter(user: { id: string; role?: string | null }): Promise<never> {
  await adoptCart(user.id);
  redirect(user.role === "admin" ? "/admin" : "/account");
}

export async function register(_: FormState, data: FormData): Promise<FormState> {
  const input = z.object({ name, email, password }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  if (!(await allowed("register", 20, 3600))) return { error: TOO_MANY };
  const requestHeaders = await headers();
  const result = await attempt(() => auth.api.signUpEmail({ body: input.data, headers: requestHeaders }), "An account with this email may already exist. Log in, or reset your password.");
  if ("error" in result) return result;
  if (!result.value.token) return { message: "Check your email. We have sent you a link to confirm your address." };
  return enter(result.value.user);
}

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const input = z.object({ email, password: z.string().min(1, "Enter your password").max(128) }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  if (!(await allowed("login", 60, 300)) || !(await allowed("login-account", 8, 300, input.data.email))) return { error: TOO_MANY };
  const requestHeaders = await headers();
  const result = await attempt(() => auth.api.signInEmail({ body: input.data, headers: requestHeaders }), "The email address or password is not correct.");
  if ("error" in result) return result;
  if ("twoFactorRedirect" in result.value) redirect("/two-factor");
  return enter(result.value.user);
}

export async function verifyLogin(_: FormState, data: FormData): Promise<FormState> {
  const code = z.string().trim().min(6).max(20).safeParse(data.get("code"));
  if (!code.success) return { error: "Enter the 6-digit code from your app, or a backup code." };
  if (!(await allowed("two-factor", 10, 300))) return { error: TOO_MANY };
  const request = { body: { code: code.data }, headers: await headers() };
  const result = await attempt<{ user: { id: string } }>(
    () => (/^\d{6}$/.test(code.data) ? auth.api.verifyTOTP(request) : auth.api.verifyBackupCode(request)),
    "This code is not correct or has expired.",
  );
  if ("error" in result) return result;
  await adoptCart(result.value.user.id);
  redirect("/account");
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

export async function requestReset(_: FormState, data: FormData): Promise<FormState> {
  const address = email.safeParse(data.get("email"));
  if (!address.success) return { error: "Enter a valid email address." };
  if (!(await allowed("reset", 5, 3600))) return { error: TOO_MANY };
  await auth.api.requestPasswordReset({ body: { email: address.data, redirectTo: "/reset-password" } });
  return { message: "If an account uses this address, a link is on its way." };
}

export async function resetPassword(_: FormState, data: FormData): Promise<FormState> {
  const input = z.object({ password, token: z.string().min(1).max(200) }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  if (!(await allowed("reset-password", 10, 3600))) return { error: TOO_MANY };
  const result = await attempt(() => auth.api.resetPassword({ body: { newPassword: input.data.password, token: input.data.token } }), "This link has expired. Ask for a new one.");
  if ("error" in result) return result;
  return { message: "Your password is changed. You can log in now." };
}

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const input = z.object({ currentPassword: z.string().min(1).max(128), password }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  if (!(await allowed("password", 8, 600, user.id))) return { error: TOO_MANY };
  const requestHeaders = await headers();
  const result = await attempt(
    () => auth.api.changePassword({ body: { currentPassword: input.data.currentPassword, newPassword: input.data.password, revokeOtherSessions: true }, headers: requestHeaders }),
    "Your current password is not correct.",
  );
  return "error" in result ? result : { message: "Password changed. Other devices are logged out." };
}

export async function updateProfile(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const input = name.safeParse(data.get("name"));
  if (!input.success) return { error: firstError(input.error) };
  await auth.api.updateUser({ body: { name: input.data }, headers: await headers() });
  return { message: "Saved." };
}

type TwoFactorSetup = { error?: string; qr?: string; secret?: string; backupCodes?: string[] };

export async function startTwoFactor(_: TwoFactorSetup, data: FormData): Promise<TwoFactorSetup> {
  const user = await requireUser();
  if (!(await allowed("password", 8, 600, user.id))) return { error: TOO_MANY };
  const requestHeaders = await headers();
  const result = await attempt(() => auth.api.enableTwoFactor({ body: { password: String(data.get("password")).slice(0, 128) }, headers: requestHeaders }), "Your password is not correct.");
  if ("error" in result) return result;
  if (result.value.method !== "totp") return { error: "This account uses another kind of code." };
  const { totpURI, backupCodes } = result.value;
  return { qr: renderSVG(totpURI), secret: new URL(totpURI).searchParams.get("secret") ?? "", backupCodes };
}

export async function finishTwoFactor(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await allowed("two-factor", 10, 300, user.id))) return { error: TOO_MANY };
  const requestHeaders = await headers();
  const result = await attempt(() => auth.api.verifyTOTP({ body: { code: String(data.get("code")).trim() }, headers: requestHeaders }), "This code is not correct. Wait for the next one and try again.");
  if ("error" in result) return result;
  redirect(user.role === "admin" ? "/admin" : "/account/security");
}

export async function stopTwoFactor(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await allowed("password", 8, 600, user.id))) return { error: TOO_MANY };
  const requestHeaders = await headers();
  const result = await attempt(() => auth.api.disableTwoFactor({ body: { password: String(data.get("password")).slice(0, 128) }, headers: requestHeaders }), "Your password is not correct.");
  if ("error" in result) return result;
  redirect("/account/security");
}
