/**
 * Problems for the coding round. Solutions are functions that the browser runs
 * against `tests` (each test calls `functionName(...args)` and deep-compares the result
 * with `expected`); the first `exampleCount` tests are shown in the statement.
 */

export interface CodingTest {
    args: unknown[];
    expected: unknown;
}

export const LANGUAGES = ["javascript", "typescript", "python"] as const;
export type Language = (typeof LANGUAGES)[number];

export interface CodingProblem {
    slug: string;
    title: string;
    difficulty: "Easy" | "Medium" | "Hard";
    topic: string;
    statement: string[];
    constraints: string[];
    functionName: string;
    /** The JavaScript starter; the same as starters.javascript. */
    starterCode: string;
    starters: Record<Language, string>;
    exampleCount: number;
    tests: CodingTest[];
}

type ValueType = "number" | "string" | "boolean" | "number[]" | "string[]" | "number[][]" | "string[][]";
const PYTHON_TYPES: Record<ValueType, string> = {
    number: "int",
    string: "str",
    boolean: "bool",
    "number[]": "list[int]",
    "string[]": "list[str]",
    "number[][]": "list[list[int]]",
    "string[][]": "list[list[str]]",
};

/** The function to fill in, in every language. */
function solve(name: string, params: Record<string, ValueType>, returns: ValueType) {
    const entries = Object.entries(params);
    const list = (write: (name: string, type: ValueType) => string) => entries.map(([n, t]) => write(n, t)).join(", ");
    const starters: Record<Language, string> = {
        javascript: `/**\n${entries.map(([n, t]) => ` * @param {${t}} ${n}\n`).join("")} * @return {${returns}}\n */\nfunction ${name}(${list((n) => n)}) {\n  // Write your solution here\n}\n`,
        typescript: `function ${name}(${list((n, t) => `${n}: ${t}`)}): ${returns} {\n  // Write your solution here\n}\n`,
        python: `def ${name}(${list((n, t) => `${n}: ${PYTHON_TYPES[t]}`)}) -> ${PYTHON_TYPES[returns]}:\n    # Write your solution here\n    pass\n`,
    };
    return { functionName: name, starterCode: starters.javascript, starters };
}

export const CODING_PROBLEMS: CodingProblem[] = [
    {
        slug: "two-sum",
        title: "Two Sum",
        difficulty: "Easy",
        topic: "Arrays",
        statement: [
            "Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target.",
            "Each input has exactly one solution, and you may not use the same element twice. Return the two indices in increasing order.",
        ],
        constraints: ["2 ≤ nums.length ≤ 10⁴", "-10⁹ ≤ nums[i], target ≤ 10⁹", "Exactly one valid answer exists"],
        ...solve("twoSum", { nums: "number[]", target: "number" }, "number[]"),
        exampleCount: 2,
        tests: [
            { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
            { args: [[3, 2, 4], 6], expected: [1, 2] },
            { args: [[3, 3], 6], expected: [0, 1] },
            { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4] },
            { args: [[0, 4, 3, 0], 0], expected: [0, 3] },
        ],
    },
    {
        slug: "valid-parentheses",
        title: "Valid Parentheses",
        difficulty: "Easy",
        topic: "Stacks & Queues",
        statement: [
            "Given a string s containing just the characters ( ) { } [ ], decide whether it is valid.",
            "A string is valid when every open bracket is closed by the same type of bracket, in the correct order.",
        ],
        constraints: ["1 ≤ s.length ≤ 10⁴", "s consists of brackets only"],
        ...solve("isValid", { s: "string" }, "boolean"),
        exampleCount: 3,
        tests: [
            { args: ["()"], expected: true },
            { args: ["()[]{}"], expected: true },
            { args: ["(]"], expected: false },
            { args: ["([)]"], expected: false },
            { args: ["{[]}"], expected: true },
            { args: ["(("], expected: false },
            { args: ["]"], expected: false },
        ],
    },
    {
        slug: "best-time-to-buy-and-sell-stock",
        title: "Best Time to Buy and Sell Stock",
        difficulty: "Easy",
        topic: "Arrays",
        statement: [
            "You are given an array prices where prices[i] is the price of a stock on day i.",
            "Choose one day to buy and a later day to sell. Return the maximum profit you can make, or 0 if no profit is possible.",
        ],
        constraints: ["1 ≤ prices.length ≤ 10⁵", "0 ≤ prices[i] ≤ 10⁴"],
        ...solve("maxProfit", { prices: "number[]" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
            { args: [[7, 6, 4, 3, 1]], expected: 0 },
            { args: [[1]], expected: 0 },
            { args: [[2, 4, 1, 7]], expected: 6 },
            { args: [[3, 3, 3]], expected: 0 },
        ],
    },
    {
        slug: "longest-substring-without-repeating-characters",
        title: "Longest Substring Without Repeating Characters",
        difficulty: "Medium",
        topic: "Sliding Window",
        statement: ["Given a string s, return the length of the longest substring that has no repeating characters."],
        constraints: ["0 ≤ s.length ≤ 5 × 10⁴", "s consists of letters, digits, symbols and spaces"],
        ...solve("lengthOfLongestSubstring", { s: "string" }, "number"),
        exampleCount: 3,
        tests: [
            { args: ["abcabcbb"], expected: 3 },
            { args: ["bbbbb"], expected: 1 },
            { args: ["pwwkew"], expected: 3 },
            { args: [""], expected: 0 },
            { args: [" "], expected: 1 },
            { args: ["abba"], expected: 2 },
            { args: ["dvdf"], expected: 3 },
        ],
    },
    {
        slug: "product-of-array-except-self",
        title: "Product of Array Except Self",
        difficulty: "Medium",
        topic: "Arrays",
        statement: [
            "Given an integer array nums, return an array answer where answer[i] is the product of every element of nums except nums[i].",
            "Solve it in O(n) time without using division.",
        ],
        constraints: ["2 ≤ nums.length ≤ 10⁵", "-30 ≤ nums[i] ≤ 30", "Every product fits in a 32-bit integer"],
        ...solve("productExceptSelf", { nums: "number[]" }, "number[]"),
        exampleCount: 2,
        tests: [
            { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
            { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
            { args: [[2, 3]], expected: [3, 2] },
            { args: [[1, 1, 1, 1]], expected: [1, 1, 1, 1] },
        ],
    },
    {
        slug: "merge-intervals",
        title: "Merge Intervals",
        difficulty: "Medium",
        topic: "Arrays",
        statement: [
            "Given an array of intervals where intervals[i] = [start, end], merge all overlapping intervals.",
            "Return the merged intervals sorted by start.",
        ],
        constraints: ["1 ≤ intervals.length ≤ 10⁴", "0 ≤ start ≤ end ≤ 10⁴"],
        ...solve("merge", { intervals: "number[][]" }, "number[][]"),
        exampleCount: 2,
        tests: [
            { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
            { args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
            { args: [[[1, 4], [0, 4]]], expected: [[0, 4]] },
            { args: [[[1, 4], [2, 3]]], expected: [[1, 4]] },
            { args: [[[5, 6]]], expected: [[5, 6]] },
        ],
    },
    {
        slug: "number-of-islands",
        title: "Number of Islands",
        difficulty: "Medium",
        topic: "Graphs",
        statement: [
            "Given a grid of \"1\" (land) and \"0\" (water), return the number of islands.",
            "An island is land connected horizontally or vertically, surrounded by water. Everything outside the grid is water.",
        ],
        constraints: ["1 ≤ rows, cols ≤ 300", "grid[i][j] is \"0\" or \"1\""],
        ...solve("numIslands", { grid: "string[][]" }, "number"),
        exampleCount: 2,
        tests: [
            {
                args: [[["1", "1", "1", "1", "0"], ["1", "1", "0", "1", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "0", "0", "0"]]],
                expected: 1,
            },
            {
                args: [[["1", "1", "0", "0", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "1", "0", "0"], ["0", "0", "0", "1", "1"]]],
                expected: 3,
            },
            { args: [[["0"]]], expected: 0 },
            { args: [[["1", "0", "1"], ["0", "1", "0"], ["1", "0", "1"]]], expected: 5 },
        ],
    },
    {
        slug: "coin-change",
        title: "Coin Change",
        difficulty: "Medium",
        topic: "DP",
        statement: [
            "You are given coin denominations coins and a total amount.",
            "Return the fewest coins needed to make up the amount, or -1 if it can't be made. You have an unlimited number of each coin.",
        ],
        constraints: ["1 ≤ coins.length ≤ 12", "1 ≤ coins[i] ≤ 2³¹ - 1", "0 ≤ amount ≤ 10⁴"],
        ...solve("coinChange", { coins: "number[]", amount: "number" }, "number"),
        exampleCount: 3,
        tests: [
            { args: [[1, 2, 5], 11], expected: 3 },
            { args: [[2], 3], expected: -1 },
            { args: [[1], 0], expected: 0 },
            { args: [[186, 419, 83, 408], 6249], expected: 20 },
            { args: [[2, 5, 10, 1], 27], expected: 4 },
        ],
    },
    {
        slug: "trapping-rain-water",
        title: "Trapping Rain Water",
        difficulty: "Hard",
        topic: "Arrays",
        statement: [
            "Given n non-negative integers for an elevation map where each bar has width 1, return how much rain water it can trap.",
        ],
        constraints: ["1 ≤ height.length ≤ 2 × 10⁴", "0 ≤ height[i] ≤ 10⁵"],
        ...solve("trap", { height: "number[]" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
            { args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
            { args: [[1]], expected: 0 },
            { args: [[3, 0, 3]], expected: 3 },
            { args: [[5, 4, 1, 2]], expected: 1 },
        ],
    },
    {
        slug: "contains-duplicate",
        title: "Contains Duplicate",
        difficulty: "Easy",
        topic: "Arrays",
        statement: [
            "Given an integer array nums, return true if any value appears more than once, and false if every value is different.",
        ],
        constraints: ["1 ≤ nums.length ≤ 10⁵", "-10⁹ ≤ nums[i] ≤ 10⁹"],
        ...solve("containsDuplicate", { nums: "number[]" }, "boolean"),
        exampleCount: 2,
        tests: [
            { args: [[1, 2, 3, 1]], expected: true },
            { args: [[1, 2, 3, 4]], expected: false },
            { args: [[7]], expected: false },
            { args: [[0, -1, -1, 5]], expected: true },
        ],
    },
    {
        slug: "valid-palindrome",
        title: "Valid Palindrome",
        difficulty: "Easy",
        topic: "Two Pointers",
        statement: [
            "A phrase is a palindrome when it reads the same forwards and backwards after ignoring capitals and removing everything except letters and digits.",
            "Given a string s, return whether it is a palindrome.",
        ],
        constraints: ["1 ≤ s.length ≤ 2 × 10⁵", "s consists of printable ASCII characters"],
        ...solve("isPalindrome", { s: "string" }, "boolean"),
        exampleCount: 2,
        tests: [
            { args: ["A man, a plan, a canal: Panama"], expected: true },
            { args: ["race a car"], expected: false },
            { args: [" "], expected: true },
            { args: ["0P"], expected: false },
            { args: ["ab_a"], expected: true },
        ],
    },
    {
        slug: "single-number",
        title: "Single Number",
        difficulty: "Easy",
        topic: "Bit Manipulation",
        statement: [
            "Every value in the array nums appears exactly twice, except for one that appears once. Return that one.",
            "Try to solve it in O(n) time with constant extra memory.",
        ],
        constraints: ["1 ≤ nums.length ≤ 3 × 10⁴", "-3 × 10⁴ ≤ nums[i] ≤ 3 × 10⁴"],
        ...solve("singleNumber", { nums: "number[]" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [[2, 2, 1]], expected: 1 },
            { args: [[4, 1, 2, 1, 2]], expected: 4 },
            { args: [[9]], expected: 9 },
            { args: [[-3, 5, -3]], expected: 5 },
        ],
    },
    {
        slug: "longest-common-prefix",
        title: "Longest Common Prefix",
        difficulty: "Easy",
        topic: "Strings",
        statement: [
            "Given an array of strings strs, return the longest prefix they all share. Return an empty string if there is none.",
        ],
        constraints: ["1 ≤ strs.length ≤ 200", "0 ≤ strs[i].length ≤ 200"],
        ...solve("longestCommonPrefix", { strs: "string[]" }, "string"),
        exampleCount: 2,
        tests: [
            { args: [["flower", "flow", "flight"]], expected: "fl" },
            { args: [["dog", "racecar", "car"]], expected: "" },
            { args: [["alone"]], expected: "alone" },
            { args: [["ab", "a"]], expected: "a" },
            { args: [["", "b"]], expected: "" },
        ],
    },
    {
        slug: "climbing-stairs",
        title: "Climbing Stairs",
        difficulty: "Easy",
        topic: "DP",
        statement: [
            "A staircase has n steps, and you can climb 1 or 2 steps at a time.",
            "Return the number of different ways to reach the top.",
        ],
        constraints: ["1 ≤ n ≤ 45"],
        ...solve("climbStairs", { n: "number" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [2], expected: 2 },
            { args: [3], expected: 3 },
            { args: [1], expected: 1 },
            { args: [10], expected: 89 },
            { args: [45], expected: 1836311903 },
        ],
    },
    {
        slug: "binary-search",
        title: "Binary Search",
        difficulty: "Easy",
        topic: "Binary Search",
        statement: [
            "Given an array nums sorted in increasing order and a target, return the index of target, or -1 if it is not there.",
            "Your solution should take O(log n) time.",
        ],
        constraints: ["1 ≤ nums.length ≤ 10⁴", "All values in nums are different"],
        ...solve("search", { nums: "number[]", target: "number" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
            { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
            { args: [[5], 5], expected: 0 },
            { args: [[1, 2], 2], expected: 1 },
            { args: [[1, 2], 0], expected: -1 },
        ],
    },
    {
        slug: "maximum-subarray",
        title: "Maximum Subarray",
        difficulty: "Medium",
        topic: "DP",
        statement: [
            "Given an integer array nums, find the run of neighbouring elements with the largest sum and return that sum.",
            "The run must hold at least one element.",
        ],
        constraints: ["1 ≤ nums.length ≤ 10⁵", "-10⁴ ≤ nums[i] ≤ 10⁴"],
        ...solve("maxSubArray", { nums: "number[]" }, "number"),
        exampleCount: 3,
        tests: [
            { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
            { args: [[1]], expected: 1 },
            { args: [[5, 4, -1, 7, 8]], expected: 23 },
            { args: [[-3, -1, -2]], expected: -1 },
        ],
    },
    {
        slug: "group-anagrams",
        title: "Group Anagrams",
        difficulty: "Medium",
        topic: "Hash Map",
        statement: [
            "Given an array of strings strs, group the words that use the same letters.",
            "Keep groups in the order their first word appears, and words in a group in their original order.",
        ],
        constraints: ["1 ≤ strs.length ≤ 10⁴", "0 ≤ strs[i].length ≤ 100", "strs[i] consists of lowercase letters"],
        ...solve("groupAnagrams", { strs: "string[]" }, "string[][]"),
        exampleCount: 2,
        tests: [
            { args: [["eat", "tea", "tan", "ate", "nat", "bat"]], expected: [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]] },
            { args: [[""]], expected: [[""]] },
            { args: [["a", "b", "a"]], expected: [["a", "a"], ["b"]] },
            { args: [["ab", "abb", "ba"]], expected: [["ab", "ba"], ["abb"]] },
        ],
    },
    {
        slug: "container-with-most-water",
        title: "Container With Most Water",
        difficulty: "Medium",
        topic: "Two Pointers",
        statement: [
            "height[i] is the height of a vertical line at position i. Pick two lines that, with the ground, form a container.",
            "Return the most water a container can hold. The container cannot be tilted.",
        ],
        constraints: ["2 ≤ height.length ≤ 10⁵", "0 ≤ height[i] ≤ 10⁴"],
        ...solve("maxArea", { height: "number[]" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
            { args: [[1, 1]], expected: 1 },
            { args: [[4, 3, 2, 1, 4]], expected: 16 },
            { args: [[1, 2, 1]], expected: 2 },
        ],
    },
    {
        slug: "three-sum",
        title: "3Sum",
        difficulty: "Medium",
        topic: "Two Pointers",
        statement: [
            "Given an integer array nums, return every different set of three values, at different positions, that adds up to 0.",
            "Sort each set in increasing order, and sort the list of sets by first value, then by second.",
        ],
        constraints: ["3 ≤ nums.length ≤ 3000", "-10⁵ ≤ nums[i] ≤ 10⁵"],
        ...solve("threeSum", { nums: "number[]" }, "number[][]"),
        exampleCount: 3,
        tests: [
            { args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]] },
            { args: [[0, 1, 1]], expected: [] },
            { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
            { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]] },
            { args: [[-2, 0, 1, 1, 2]], expected: [[-2, 0, 2], [-2, 1, 1]] },
        ],
    },
    {
        slug: "search-in-rotated-sorted-array",
        title: "Search in Rotated Sorted Array",
        difficulty: "Medium",
        topic: "Binary Search",
        statement: [
            "An increasing array of different values was rotated: some number of elements moved from the front to the back, keeping their order.",
            "Given the rotated array nums and a target, return the index of target, or -1. Your solution should take O(log n) time.",
        ],
        constraints: ["1 ≤ nums.length ≤ 5000", "-10⁴ ≤ nums[i], target ≤ 10⁴"],
        ...solve("searchRotated", { nums: "number[]", target: "number" }, "number"),
        exampleCount: 3,
        tests: [
            { args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
            { args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
            { args: [[1], 0], expected: -1 },
            { args: [[3, 1], 1], expected: 1 },
            { args: [[5, 1, 3], 5], expected: 0 },
            { args: [[1, 3], 3], expected: 1 },
        ],
    },
    {
        slug: "top-k-frequent-elements",
        title: "Top K Frequent Elements",
        difficulty: "Medium",
        topic: "Heaps",
        statement: [
            "Given an integer array nums and a number k, return the k values that appear most often.",
            "Return them from most to least frequent. When two values appear equally often, the smaller one comes first.",
        ],
        constraints: ["1 ≤ nums.length ≤ 10⁵", "1 ≤ k ≤ number of different values"],
        ...solve("topKFrequent", { nums: "number[]", k: "number" }, "number[]"),
        exampleCount: 2,
        tests: [
            { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
            { args: [[1], 1], expected: [1] },
            { args: [[4, 4, 6, 6, 5], 2], expected: [4, 6] },
            { args: [[-1, -1, 10, 2, 10, 10], 3], expected: [10, -1, 2] },
        ],
    },
    {
        slug: "daily-temperatures",
        title: "Daily Temperatures",
        difficulty: "Medium",
        topic: "Stacks & Queues",
        statement: [
            "temperatures[i] is the temperature on day i. For each day, return how many days you have to wait for a warmer one, or 0 if none comes.",
        ],
        constraints: ["1 ≤ temperatures.length ≤ 10⁵", "30 ≤ temperatures[i] ≤ 100"],
        ...solve("dailyTemperatures", { temperatures: "number[]" }, "number[]"),
        exampleCount: 2,
        tests: [
            { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
            { args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
            { args: [[60, 50, 40]], expected: [0, 0, 0] },
            { args: [[50, 50, 51]], expected: [2, 1, 0] },
        ],
    },
    {
        slug: "house-robber",
        title: "House Robber",
        difficulty: "Medium",
        topic: "DP",
        statement: [
            "nums[i] is the money in house i of a street. Taking money from two neighbouring houses sets off the alarm.",
            "Return the most money you can take without setting it off.",
        ],
        constraints: ["1 ≤ nums.length ≤ 100", "0 ≤ nums[i] ≤ 400"],
        ...solve("rob", { nums: "number[]" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [[1, 2, 3, 1]], expected: 4 },
            { args: [[2, 7, 9, 3, 1]], expected: 12 },
            { args: [[5]], expected: 5 },
            { args: [[2, 1, 1, 2]], expected: 4 },
        ],
    },
    {
        slug: "longest-increasing-subsequence",
        title: "Longest Increasing Subsequence",
        difficulty: "Medium",
        topic: "DP",
        statement: [
            "Given an integer array nums, return the length of the longest strictly increasing subsequence.",
            "A subsequence keeps the original order but can leave elements out.",
        ],
        constraints: ["1 ≤ nums.length ≤ 2500", "-10⁴ ≤ nums[i] ≤ 10⁴"],
        ...solve("lengthOfLIS", { nums: "number[]" }, "number"),
        exampleCount: 3,
        tests: [
            { args: [[10, 9, 2, 5, 3, 7, 101, 18]], expected: 4 },
            { args: [[0, 1, 0, 3, 2, 3]], expected: 4 },
            { args: [[7, 7, 7, 7]], expected: 1 },
            { args: [[4, 10, 4, 3, 8, 9]], expected: 3 },
        ],
    },
    {
        slug: "word-break",
        title: "Word Break",
        difficulty: "Medium",
        topic: "DP",
        statement: [
            "Given a string s and a list of words wordDict, return whether s can be split into words from the list.",
            "A word can be used more than once.",
        ],
        constraints: ["1 ≤ s.length ≤ 300", "1 ≤ wordDict.length ≤ 1000", "1 ≤ wordDict[i].length ≤ 20"],
        ...solve("wordBreak", { s: "string", wordDict: "string[]" }, "boolean"),
        exampleCount: 3,
        tests: [
            { args: ["leetcode", ["leet", "code"]], expected: true },
            { args: ["applepenapple", ["apple", "pen"]], expected: true },
            { args: ["catsandog", ["cats", "dog", "sand", "and", "cat"]], expected: false },
            { args: ["aaaaaaa", ["aaaa", "aaa"]], expected: true },
            { args: ["ab", ["a"]], expected: false },
        ],
    },
    {
        slug: "course-schedule",
        title: "Course Schedule",
        difficulty: "Medium",
        topic: "Graphs",
        statement: [
            "There are numCourses courses, numbered from 0. Each pair [a, b] in prerequisites means you must finish course b before course a.",
            "Return whether it is possible to finish every course.",
        ],
        constraints: ["1 ≤ numCourses ≤ 2000", "0 ≤ prerequisites.length ≤ 5000"],
        ...solve("canFinish", { numCourses: "number", prerequisites: "number[][]" }, "boolean"),
        exampleCount: 2,
        tests: [
            { args: [2, [[1, 0]]], expected: true },
            { args: [2, [[1, 0], [0, 1]]], expected: false },
            { args: [1, []], expected: true },
            { args: [4, [[1, 0], [2, 1], [3, 2], [1, 3]]], expected: false },
            { args: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expected: true },
        ],
    },
    {
        slug: "rotting-oranges",
        title: "Rotting Oranges",
        difficulty: "Medium",
        topic: "Graphs",
        statement: [
            "Each cell of a grid is 0 (empty), 1 (a fresh orange) or 2 (a rotten orange). Every minute, fresh oranges next to a rotten one, horizontally or vertically, become rotten.",
            "Return the minutes until no fresh orange is left, or -1 if that never happens.",
        ],
        constraints: ["1 ≤ rows, cols ≤ 10"],
        ...solve("orangesRotting", { grid: "number[][]" }, "number"),
        exampleCount: 3,
        tests: [
            { args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expected: 4 },
            { args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expected: -1 },
            { args: [[[0, 2]]], expected: 0 },
            { args: [[[1]]], expected: -1 },
            { args: [[[2, 1, 1, 1, 2]]], expected: 2 },
        ],
    },
    {
        slug: "generate-parentheses",
        title: "Generate Parentheses",
        difficulty: "Medium",
        topic: "Backtracking",
        statement: [
            "Given n pairs of parentheses, return every valid way to write them, in alphabetical order, where ( comes before ).",
        ],
        constraints: ["1 ≤ n ≤ 8"],
        ...solve("generateParenthesis", { n: "number" }, "string[]"),
        exampleCount: 2,
        tests: [
            { args: [3], expected: ["((()))", "(()())", "(())()", "()(())", "()()()"] },
            { args: [1], expected: ["()"] },
            { args: [2], expected: ["(())", "()()"] },
        ],
    },
    {
        slug: "minimum-window-substring",
        title: "Minimum Window Substring",
        difficulty: "Hard",
        topic: "Sliding Window",
        statement: [
            "Given strings s and t, return the shortest part of s that contains every character of t, counting repeats.",
            "Return an empty string if there is none. If several are equally short, return the first.",
        ],
        constraints: ["1 ≤ s.length, t.length ≤ 10⁵", "s and t consist of English letters"],
        ...solve("minWindow", { s: "string", t: "string" }, "string"),
        exampleCount: 3,
        tests: [
            { args: ["ADOBECODEBANC", "ABC"], expected: "BANC" },
            { args: ["a", "a"], expected: "a" },
            { args: ["a", "aa"], expected: "" },
            { args: ["abcabc", "ca"], expected: "ca" },
            { args: ["aabbcc", "abc"], expected: "abbc" },
        ],
    },
    {
        slug: "edit-distance",
        title: "Edit Distance",
        difficulty: "Hard",
        topic: "DP",
        statement: [
            "Given two words, return the fewest steps needed to turn word1 into word2.",
            "A step inserts, deletes or replaces one character.",
        ],
        constraints: ["0 ≤ word1.length, word2.length ≤ 500", "Both consist of lowercase letters"],
        ...solve("minDistance", { word1: "string", word2: "string" }, "number"),
        exampleCount: 2,
        tests: [
            { args: ["horse", "ros"], expected: 3 },
            { args: ["intention", "execution"], expected: 5 },
            { args: ["", "abc"], expected: 3 },
            { args: ["same", "same"], expected: 0 },
            { args: ["a", "b"], expected: 1 },
        ],
    },
    {
        slug: "n-queens-count",
        title: "N-Queens: Count the Solutions",
        difficulty: "Hard",
        topic: "Backtracking",
        statement: [
            "Place n queens on an n × n chessboard so that no two attack each other: no two share a row, a column or a diagonal.",
            "Return the number of different ways to do it.",
        ],
        constraints: ["1 ≤ n ≤ 9"],
        ...solve("totalNQueens", { n: "number" }, "number"),
        exampleCount: 2,
        tests: [
            { args: [4], expected: 2 },
            { args: [1], expected: 1 },
            { args: [2], expected: 0 },
            { args: [6], expected: 4 },
            { args: [8], expected: 92 },
        ],
    },
];

export const findCodingProblem = (slug: string) => CODING_PROBLEMS.find((p) => p.slug === slug);
