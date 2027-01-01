import { isIPv4, isIPv6 } from "node:net";
import type { Request } from "express";

/**
 * Where a request comes from, for limits on people who aren't signed in.
 *
 * On Render every request passes through Cloudflare, so req.ip is the address of a proxy that
 * many visitors share. Cloudflare puts the visitor's own address in a header, replacing
 * whatever they send in it themselves (https://render.com/articles/host-pocketbase-on-render).
 */
export function visitorOf(req: Pick<Request, "ip" | "headers">): string {
    const header = process.env.RENDER ? req.headers["cf-connecting-ip"] : undefined;
    const address = typeof header === "string" && (isIPv4(header) || isIPv6(header)) ? header : (req.ip ?? "");
    return networkOf(address);
}

/** One home or phone has a whole block (/64) of IPv6 addresses to pick from, so those count as one visitor. */
export function networkOf(address: string): string {
    const v4 = address.replace(/^::ffff:(?=\d+\.)/i, "");
    if (!isIPv6(v4)) return v4;
    const [head = "", tail] = v4.toLowerCase().split("::");
    const start = head ? head.split(":") : [];
    const end = tail ? tail.split(":") : [];
    const groups = tail === undefined ? start : [...start, ...Array<string>(8 - start.length - end.length).fill("0"), ...end];
    return groups.slice(0, 4).join(":");
}
