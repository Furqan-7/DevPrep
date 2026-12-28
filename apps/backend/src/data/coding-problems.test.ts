import assert from "node:assert/strict";
import { test } from "node:test";
import { CODING_PROBLEMS } from "./coding-problems";

/** A working solution per problem, to prove the expected values are right and the problem can be solved. */
const count = (s: Iterable<any>) => [...s].reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<any, number>());
const flood = (grid: any[][], seen = new Set<string>()) =>
    function visit(r: number, c: number): number {
        if (grid[r]?.[c] !== "1" || seen.has(`${r},${c}`)) return 0;
        seen.add(`${r},${c}`);
        return 1 + visit(r + 1, c) + visit(r - 1, c) + visit(r, c + 1) + visit(r, c - 1);
    };
const queens = (n: number, r = 0, used: number[] = []): number =>
    r === n ? 1 : Array.from({ length: n }, (_, c) => c).filter((c) => used.every((u, i) => u !== c && Math.abs(u - c) !== r - i)).reduce((t, c) => t + queens(n, r + 1, [...used, c]), 0);
const parens = (n: number, open = 0, s = ""): string[] =>
    s.length === 2 * n ? [s] : [...(open < n ? parens(n, open + 1, s + "(") : []), ...(s.length - open < open ? parens(n, open, s + ")") : [])];
const pairs = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (_, k) => [i, i + k + 1] as const)).flat();

const SOLUTIONS: Record<string, (...args: any[]) => unknown> = {
    "two-sum": (a, t) => pairs(a.length).find(([i, j]) => a[i] + a[j] === t),
    "valid-parentheses": (s) => { let p; do { p = s; s = s.replace(/\(\)|\[\]|\{\}/g, ""); } while (p !== s); return s === ""; },
    "best-time-to-buy-and-sell-stock": (a) => Math.max(0, ...pairs(a.length).map(([i, j]) => a[j] - a[i])),
    "longest-substring-without-repeating-characters": (s) => Math.max(0, ...pairs(s.length + 1).map(([i, j]) => s.slice(i, j)).filter((x) => new Set(x).size === x.length).map((x) => x.length)),
    "product-of-array-except-self": (a) => a.map((_: number, i: number) => a.reduce((p: number, x: number, j: number) => (i === j ? p : p * x), 1) + 0),
    "merge-intervals": (a) => [...a].sort((x, y) => x[0] - y[0]).reduce((out, [s, e]) => (out.length && s <= out.at(-1)[1] ? (out.at(-1)[1] = Math.max(e, out.at(-1)[1])) : out.push([s, e]), out), []),
    "number-of-islands": (g) => { const visit = flood(g); return g.flatMap((row: string[], r: number) => row.map((_, c) => visit(r, c))).filter(Boolean).length; },
    "coin-change": (coins, amount) => { const d = [0]; for (let i = 1; i <= amount; i++) d[i] = Math.min(...coins.map((c: number) => (i >= c ? d[i - c]! + 1 : Infinity))); return Number.isFinite(d[amount]!) ? d[amount] : -1; },
    "trapping-rain-water": (h) => h.reduce((t: number, x: number, i: number) => t + Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - x, 0),
    "contains-duplicate": (a) => new Set(a).size !== a.length,
    "valid-palindrome": (s) => { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ""); return t === [...t].reverse().join(""); },
    "single-number": (a) => a.reduce((x: number, y: number) => x ^ y, 0),
    "longest-common-prefix": (a) => { let p = a[0]; while (!a.every((s: string) => s.startsWith(p))) p = p.slice(0, -1); return p; },
    "climbing-stairs": (n) => { let [a, b] = [1, 1]; for (let i = 1; i < n; i++) [a, b] = [b, a + b]; return b; },
    "binary-search": (a, t) => a.indexOf(t),
    "maximum-subarray": (a) => Math.max(...pairs(a.length + 1).map(([i, j]) => a.slice(i, j).reduce((x: number, y: number) => x + y, 0))),
    "group-anagrams": (a) => [...a.reduce((m: Map<string, string[]>, w: string) => { const k = [...w].sort().join(""); return m.set(k, [...(m.get(k) ?? []), w]); }, new Map()).values()],
    "container-with-most-water": (h) => Math.max(...pairs(h.length).map(([i, j]) => (j - i) * Math.min(h[i], h[j]))),
    "three-sum": (a) => [...new Set(pairs(a.length).flatMap(([i, j]) => a.slice(j + 1).filter((x: number) => x + a[i] + a[j] === 0).map((x: number) => JSON.stringify([x, a[i], a[j]].sort((p, q) => p - q)))))].map((s: any) => JSON.parse(s)).sort((x, y) => x[0] - y[0] || x[1] - y[1]),
    "search-in-rotated-sorted-array": (a, t) => a.indexOf(t),
    "top-k-frequent-elements": (a, k) => [...count(a)].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, k).map(([v]) => v),
    "daily-temperatures": (a) => a.map((x: number, i: number) => Math.max(0, a.findIndex((y: number, j: number) => j > i && y > x) - i)),
    "house-robber": (a) => a.reduce(([p, q]: number[], x: number) => [q, Math.max(q!, p! + x)], [0, 0])[1],
    "longest-increasing-subsequence": (a) => { const d: number[] = []; a.forEach((x: number, i: number) => (d[i] = 1 + Math.max(0, ...d.filter((_, j) => a[j] < x)))); return Math.max(...d); },
    "word-break": (s, words) => { const ok = [true]; for (let i = 1; i <= s.length; i++) ok[i] = words.some((w: string) => ok[i - w.length] && s.slice(0, i).endsWith(w)); return ok[s.length]; },
    "course-schedule": (n, pre) => { const done = new Set<number>(); for (let i = 0; i < n; i++) for (let c = 0; c < n; c++) if (pre.every(([a, b]: number[]) => a !== c || done.has(b!))) done.add(c); return done.size === n; },
    "rotting-oranges": (g) => { for (let t = 0; ; t++) { const next = g.map((r: number[], i: number) => r.map((v, j) => (v === 1 && [g[i - 1]?.[j], g[i + 1]?.[j], r[j - 1], r[j + 1]].includes(2) ? 2 : v))); if (JSON.stringify(next) === JSON.stringify(g)) return g.flat().includes(1) ? -1 : t; g = next; } },
    "generate-parentheses": (n) => parens(n),
    "minimum-window-substring": (s, t) => pairs(s.length + 1).map(([i, j]) => s.slice(i, j)).filter((w) => [...count(t)].every(([c, k]) => (count(w).get(c) ?? 0) >= k)).sort((a, b) => a.length - b.length)[0] ?? "",
    "edit-distance": (a, b) => { const f = (i: number, j: number): number => (i === a.length ? b.length - j : j === b.length ? a.length - i : a[i] === b[j] ? f(i + 1, j + 1) : 1 + Math.min(f(i + 1, j), f(i, j + 1), f(i + 1, j + 1))); return f(0, 0); },
    "n-queens-count": (n) => queens(n),
};

test("every problem has a working solution that passes its tests", () => {
    assert.deepEqual(Object.keys(SOLUTIONS).sort(), CODING_PROBLEMS.map((p) => p.slug).sort());
    for (const p of CODING_PROBLEMS) {
        p.tests.forEach((t, i) => assert.deepEqual(SOLUTIONS[p.slug]!(...structuredClone(t.args)), t.expected, `${p.slug} test ${i + 1}`));
        assert.ok(p.exampleCount <= p.tests.length, p.slug);
    }
});

test("starters name the function in every language", () => {
    for (const p of CODING_PROBLEMS) {
        assert.ok(p.starters.javascript.includes(`function ${p.functionName}(`));
        assert.ok(p.starters.typescript.includes(`function ${p.functionName}(`));
        assert.ok(p.starters.python.includes(`def ${p.functionName}(`));
    }
    const twoSum = CODING_PROBLEMS[0]!.starters;
    assert.equal(twoSum.javascript, "/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n  // Write your solution here\n}\n");
    assert.equal(twoSum.python, "def twoSum(nums: list[int], target: int) -> list[int]:\n    # Write your solution here\n    pass\n");
});
