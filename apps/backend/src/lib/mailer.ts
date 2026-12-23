import nodemailer, { type Transporter } from "nodemailer";

/**
 * Sends email through SMTP when SMTP_HOST is set (SMTP_PORT, SMTP_USER, SMTP_PASS,
 * MAIL_FROM). Without it, outside production the message is printed to the server log
 * so password resets can be tested locally; in production it is dropped with a warning.
 */

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
    if (transporter !== undefined) return transporter;
    const host = process.env.SMTP_HOST?.trim();
    if (!host) return (transporter = null);
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    return transporter;
}

interface Mail {
    to: string;
    subject: string;
    text: string;
    html?: string;
    replyTo?: string;
    /** Adds the headers mail apps use to offer "Unsubscribe". */
    unsubscribeUrl?: string;
}

/** False when emails can't be delivered: no SMTP server is configured. */
export const canSendMail = () => getTransporter() !== null;

export async function sendMail({ to, subject, text, html, replyTo, unsubscribeUrl }: Mail): Promise<void> {
    const t = getTransporter();
    if (!t) {
        if (process.env.NODE_ENV === "production") console.warn("[mailer] SMTP_HOST is not set; email not sent:", subject);
        else console.log(`[mailer] (dev, not sent) To: ${to}\nSubject: ${subject}\n\n${text}`);
        return;
    }
    await t.sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
        html,
        replyTo: replyTo ?? (process.env.SUPPORT_EMAIL?.trim() || undefined),
        headers: unsubscribeUrl ? { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
    });
}

/** Base URL of the frontend, for links in emails. */
export function frontendUrl(): string {
    const configured = process.env.FRONTEND_URL?.trim() || process.env.CORS_ORIGIN?.split(",")[0]?.trim();
    if (configured && configured !== "*") return configured.replace(/\/$/, "");
    return process.env.NODE_ENV === "production" ? "https://dev-prep-frontend.vercel.app" : "http://localhost:3000";
}

/** Base URL of this API, for links in emails that need no page. Render sets RENDER_EXTERNAL_URL. */
export function apiUrl(): string {
    const configured = process.env.API_URL?.trim() || process.env.RENDER_EXTERNAL_URL?.trim();
    return (configured || `http://localhost:${process.env.PORT || 3001}`).replace(/\/$/, "");
}
