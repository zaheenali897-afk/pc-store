/** Gives an existing account access to the admin: npm run admin -- person@example.com */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const email = process.argv[2]?.toLowerCase();
if (!email) throw new Error("Add the email address of an account that is already registered.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL }) });
const { count } = await db.user.updateMany({ where: { email }, data: { role: "admin" } });
if (count === 1) await db.auditLog.create({ data: { actorId: "setup", actorName: "Setup command", action: "Gave admin access", target: email } });
await db.$disconnect();
console.log(count ? "Done. Log in and set up two-step login to open the admin." : "No account uses this address. Register in the store first.");
process.exitCode = count ? 0 : 1;
