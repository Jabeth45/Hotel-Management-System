import nodemailer from "nodemailer";
import { env } from "../env.js";

const transport = nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT });

export const sendInvite = (to: string) =>
  transport.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: "You are invited to the hotel system",
    text: `Sign in with this Google account: ${env.API_URL}/api/auth/google`,
  });
