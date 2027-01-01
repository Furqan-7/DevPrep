import * as Sentry from "@sentry/node";

/** Of the library's defaults, only what describes the error itself. */
const USED = new Set(["EventFilters", "FunctionToString", "LinkedErrors", "Dedupe", "NodeSystemError", "OnUncaughtException", "OnUnhandledRejection", "ContextLines"]);

/**
 * Error monitoring, on when SENTRY_DSN is set. Every handled failure is already logged
 * with console.error, so those logs are what gets reported, next to crashes. Request
 * details aren't sent: answers, resumes and tokens must not end up in a report.
 */
export function startMonitoring(server: string) {
    // Otherwise one error that nobody handled ends the server, and with it everyone's interview
    process.on("unhandledRejection", (reason) => console.error("[unhandled]", reason));

    const dsn = process.env.SENTRY_DSN?.trim();
    if (!dsn) return;
    Sentry.init({
        dsn,
        environment: process.env.NODE_ENV || "development",
        integrations: (defaults) => [
            ...defaults.filter((i) => USED.has(i.name)),
            Sentry.captureConsoleIntegration({ levels: ["error"] }),
        ],
        initialScope: { tags: { server } },
        beforeSend: ({ request, user, extra, ...event }) => event,
    });
    console.log("[monitoring] Errors are reported");
}
