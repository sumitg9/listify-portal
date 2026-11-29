import fs from "node:fs";
import path from "node:path";

function readDatabaseUrlFromEnvFile() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return "";
  const content = fs.readFileSync(envPath, "utf8");
  const match = content.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/m);
  if (!match) return "";
  return match[1].trim().replace(/^["']|["']$/g, "");
}

const target = (process.argv[2] || "").toLowerCase();
let provider = "";

if (target === "auto") {
  const dbUrl = (process.env.DATABASE_URL || readDatabaseUrlFromEnvFile()).trim();
  if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
    provider = "postgresql";
  } else if (dbUrl.startsWith("file:")) {
    provider = "sqlite";
  } else {
    console.log("switch-db(auto): DATABASE_URL not set or unrecognized; keeping prisma/schema.prisma as-is.");
    process.exit(0);
  }
} else if (target === "sqlite") {
  provider = "sqlite";
} else if (target === "postgres" || target === "postgresql") {
  provider = "postgresql";
} else {
  console.error("Usage: node scripts/switch-db.mjs <sqlite|postgres|auto>");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
const schema = fs.readFileSync(schemaPath, "utf8");

const updated = schema.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${provider}"`
);

if (updated === schema) {
  console.log(`prisma/schema.prisma is already configured for "${provider}".`);
} else {
  fs.writeFileSync(schemaPath, updated, "utf8");
  console.log(`Updated prisma/schema.prisma datasource provider to "${provider}".`);
}
