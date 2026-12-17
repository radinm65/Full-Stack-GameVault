import "dotenv/config";
import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined in environment variables");
}

const sql = neon(databaseUrl);

export async function connectPostgres() {
  const result = await sql`SELECT NOW()`;
  console.log("PostgreSQL connected:", result);
}

export default sql;
