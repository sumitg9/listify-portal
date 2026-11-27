import fs from "node:fs";
import path from "node:path";

const target = (process.argv[2] || "").toLowerCase();
if (!["sqlite", "postgres", "postgresql"].includes(target)) {
  console.error("Usage: node scripts/switch-db.mjs <sqlite|postgres>");
  process.exit(1);
}

const provider = target === "sqlite" ? "sqlite" : "postgresql";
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
