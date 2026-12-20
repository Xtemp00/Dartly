import { getDatabase } from "@netlify/database";
import { notify } from "../../api/mobile.mjs";
export default async () => {
  if (process.env.CONTEXT && process.env.CONTEXT !== "production") return;
  const { pool } = getDatabase();
  try {
    await notify(async (q, p) => (await pool.query(q, p)).rows);
  } finally {
    await pool.end();
  }
};
export const config = { schedule: "0 7,8,11,12,17,18 * * *" };
