import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const getUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session && !session.user.disabled ? session.user : null;
});

export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}

/** Every admin page and admin action starts here. Admins must have two-step login switched on. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/account");
  if (!user.twoFactorEnabled) redirect("/account/security?admin=1");
  return user;
}
