import { getDatabase } from "@netlify/database";
import nodemailer from "nodemailer";
import { handle } from "../../api/handler.mjs";

let db;
async function sql(statement, params = []) {
  db ??= getDatabase();
  return (await db.pool.query(statement, params)).rows;
}
const { SMTP_URL, MAIL_FROM } = process.env;
const sendCode =
  SMTP_URL && MAIL_FROM
    ? async (email, pin) => {
        await nodemailer.createTransport(SMTP_URL).sendMail({
          from: MAIL_FROM,
          to: email,
          subject: "Ton code Dartly",
          text:
            "Ton code de confirmation Dartly est " +
            pin +
            ". Il expire dans 10 minutes.",
        });
      }
    : null;
export default (request, context) =>
  handle(request, { sql, ip: context.ip, sendCode });
export const config = { path: "/api/*" };
