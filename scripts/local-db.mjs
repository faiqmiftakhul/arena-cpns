// PostgreSQL lokal untuk pengembangan tanpa Docker. Pemakaian: npm run db:local
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import { existsSync } from "node:fs";

const dataDir = path.join(process.cwd(), ".localdb");
const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port: 54329,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

if (!existsSync(path.join(dataDir, "PG_VERSION"))) await pg.initialise();
await pg.start();
try {
  await pg.createDatabase("arena_cpns");
} catch {
  /* sudah ada */
}
console.log("PostgreSQL lokal jalan di postgres://postgres:postgres@localhost:54329/arena_cpns (Ctrl+C untuk berhenti)");

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
