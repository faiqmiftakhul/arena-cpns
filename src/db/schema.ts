import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/* ---------- Tabel autentikasi (dipakai better-auth) ---------- */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("peserta"), // peserta | admin
  status: text("status").notNull().default("pending"), // pending | approved | blocked
  accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ---------- Bank soal ---------- */

export const packages = pgTable("packages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  type: text("type").notNull().default("SKD"), // SKD | MINI
  free: boolean("free").notNull().default(false), // true: bisa dikerjakan semua akun yang tidak diblokir
  durationMin: integer("duration_min").notNull().default(100),
  status: text("status").notNull().default("draft"), // draft | published
  version: integer("version").notNull().default(1),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    packageId: integer("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    subtest: text("subtest").notNull(), // TWK | TIU | TKP
    subtopic: text("subtopic").notNull(),
    difficulty: text("difficulty"),
    body: text("body").notNull(),
    image: text("image"),
    explanation: text("explanation").notNull().default(""),
    source: text("source"),
  },
  (t) => [uniqueIndex("questions_package_number").on(t.packageId, t.number)],
);

export const options = pgTable(
  "options",
  {
    id: serial("id").primaryKey(),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    body: text("body").notNull().default(""),
    image: text("image"),
    isCorrect: boolean("is_correct").notNull().default(false),
    score: integer("score"),
  },
  (t) => [index("options_question").on(t.questionId)],
);

/* ---------- Pengerjaan ---------- */

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    packageId: integer("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("in_progress"), // in_progress | submitted | expired | cancelled
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    scoreTwk: integer("score_twk"),
    scoreTiu: integer("score_tiu"),
    scoreTkp: integer("score_tkp"),
    total: integer("total"),
    passed: boolean("passed"),
  },
  (t) => [
    index("attempts_user").on(t.userId),
    uniqueIndex("attempts_one_active")
      .on(t.userId, t.packageId)
      .where(sql`${t.status} = 'in_progress'`),
  ],
);

export const answers = pgTable(
  "answers",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    optionId: integer("option_id").references(() => options.id, { onDelete: "set null" }),
    flagged: boolean("flagged").notNull().default(false),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.questionId] })],
);

/* ---------- Akses dan pembayaran ---------- */

export const allowedEmails = pgTable("allowed_emails", {
  email: text("email").primaryKey(),
  accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }),
  addedBy: text("added_by"),
  createdAt: createdAt(),
});

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    uniqueCode: integer("unique_code").notNull(),
    totalDue: integer("total_due").notNull(),
    status: text("status").notNull().default("awaiting"), // awaiting | submitted | verified | rejected
    senderName: text("sender_name"),
    senderBank: text("sender_bank"),
    transferDate: text("transfer_date"),
    proofPath: text("proof_path"),
    rejectReason: text("reject_reason"),
    verifiedBy: text("verified_by"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("payments_user").on(t.userId), index("payments_status").on(t.status)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

export const accessLogs = pgTable("access_logs", {
  id: serial("id").primaryKey(),
  adminId: text("admin_id"),
  userId: text("user_id"),
  action: text("action").notNull(),
  detail: text("detail"),
  createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
export type Payment = typeof payments.$inferSelect;
