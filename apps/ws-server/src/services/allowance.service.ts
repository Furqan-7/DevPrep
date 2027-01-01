/**
 * How much of the paid voice services one person may use in a day: far more than a day of real
 * interviews needs, but it stops a script that has an account. Kept in memory, so a restart
 * starts the day again.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
/** Speech turned into text. A long answer counts more than once, see "speech_paused" in index.ts. */
const LISTEN_SECONDS = 4 * 60 * 60;
/** What Zara says, in characters; an interview is about 5,000. */
const SPEAK_CHARS = 60_000;

interface Day {
    until: number;
    seconds: number;
    chars: number;
}

const people = new Map<string, Day>();

/**
 * The account a sign-in belongs to. It doesn't check the signature, so it is only for sign-ins
 * the backend has just accepted.
 */
function accountOf(token: string): string {
    try {
        const { userId } = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());
        if (userId) return `user ${userId}`;
    } catch {
        /* not a token of ours */
    }
    return token;
}

export class Allowance {
    private readonly account: string;

    constructor(token: string) {
        this.account = accountOf(token);
        const now = Date.now();
        for (const [account, day] of people) if (day.until <= now) people.delete(account);
    }

    private today(): Day {
        const now = Date.now();
        let day = people.get(this.account);
        if (!day || day.until <= now) {
            day = { until: now + DAY_MS, seconds: 0, chars: 0 };
            people.set(this.account, day);
        }
        return day;
    }

    heard(seconds: number) {
        this.today().seconds += seconds;
    }

    said(text: string) {
        this.today().chars += text.length;
    }

    /** Half the listening is gone, so leave out the work that only saves time. */
    get low(): boolean {
        return this.today().seconds > LISTEN_SECONDS / 2;
    }

    /** Nothing is left for today. */
    get spent(): boolean {
        const { seconds, chars } = this.today();
        return seconds > LISTEN_SECONDS || chars > SPEAK_CHARS;
    }
}
