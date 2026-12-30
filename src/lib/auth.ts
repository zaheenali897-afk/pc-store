import "server-only";
import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { db } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site";

export const auth = betterAuth({
  appName: "Store",
  baseURL: siteUrl(),
  database: prismaAdapter(db, { provider: "postgresql" }),
  user: {
    additionalFields: {
      // input: false means a visitor can never set these at sign-up.
      role: { type: "string", defaultValue: "customer", input: false },
      disabled: { type: "boolean", defaultValue: false, input: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    requireEmailVerification: mailConfigured(),
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) =>
      sendMail({ to: user.email, subject: "Choose a new password", text: `Open this link to choose a new password:\n${url}\n\nIt works for one hour. If you did not ask for it, ignore this email.` }),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) =>
      sendMail({ to: user.email, subject: "Confirm your email address", text: `Open this link to confirm your email address:\n${url}` }),
  },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 300, max: 8 },
      "/sign-up/email": { window: 3600, max: 10 },
      "/request-password-reset": { window: 3600, max: 5 },
      "/two-factor/*": { window: 300, max: 10 },
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await db.user.findUnique({ where: { id: session.userId }, select: { disabled: true } });
          if (user?.disabled) throw new APIError("FORBIDDEN", { message: "This account is closed. Contact the store." });
        },
      },
    },
  },
  plugins: [twoFactor(), nextCookies()],
});
