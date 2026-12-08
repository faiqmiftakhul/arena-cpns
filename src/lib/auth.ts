import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSetting } from "./settings";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string) {
  return adminEmails().includes(email.toLowerCase());
}

async function findAllowed(email: string) {
  const [row] = await db
    .select()
    .from(schema.allowedEmails)
    .where(eq(schema.allowedEmails.email, email.toLowerCase()));
  return row;
}

export const auth = betterAuth({
  appName: "Arena CPNS",
  baseURL: process.env.APP_URL,
  secret: process.env.AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const email = user.email.toLowerCase();
          if (isAdminEmail(email)) return { data: { ...user, email } };
          if (await findAllowed(email)) return { data: { ...user, email } };
          // Bila pendaftaran baru ditutup, akun yang tidak ada di daftar izin ditolak.
          if (!(await getSetting("acceptNewSignups"))) return false;
          return { data: { ...user, email } };
        },
        after: async (user) => {
          const email = user.email.toLowerCase();
          if (isAdminEmail(email)) {
            await db
              .update(schema.users)
              .set({ role: "admin", status: "approved", approvedAt: new Date() })
              .where(eq(schema.users.id, user.id));
            return;
          }
          const allowed = await findAllowed(email);
          if (allowed) {
            await db
              .update(schema.users)
              .set({
                status: "approved",
                accessExpiresAt: allowed.accessExpiresAt,
                approvedBy: allowed.addedBy,
                approvedAt: new Date(),
              })
              .where(eq(schema.users.id, user.id));
            await db.delete(schema.allowedEmails).where(eq(schema.allowedEmails.email, email));
            await db.insert(schema.accessLogs).values({
              adminId: allowed.addedBy,
              userId: user.id,
              action: "approve_allowlist",
              detail: email,
            });
          }
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          const [u] = await db.select().from(schema.users).where(eq(schema.users.id, session.userId));
          if (!u) return;
          const patch: Partial<typeof schema.users.$inferInsert> = { lastLoginAt: new Date() };
          if (isAdminEmail(u.email) && (u.role !== "admin" || u.status !== "approved")) {
            patch.role = "admin";
            patch.status = "approved";
          }
          await db.update(schema.users).set(patch).where(eq(schema.users.id, u.id));
        },
      },
    },
  },
  plugins: [nextCookies()],
});
