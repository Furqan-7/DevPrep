import type { BankQuestion, Topic } from "./question-bank/types";

/**
 * The skill each part of the question bank tests, in the words people use on a profile.
 * A topic with one name covers all of its subtopics; the others name them one by one.
 */
export const SKILL_NAMES: Record<Topic, string | Record<string, string>> = {
    "Data structures & algorithms": {
        "Complexity analysis": "Complexity analysis",
        "Arrays & hashing": "Arrays & strings",
        "Two pointers": "Arrays & strings",
        "Sliding window": "Arrays & strings",
        "Prefix sums": "Arrays & strings",
        Intervals: "Arrays & strings",
        "Stacks, queues & monotonic stack": "Stacks & queues",
        "Linked lists": "Linked lists",
        "Binary search": "Binary search",
        "Trees & BST": "Trees",
        Tries: "Trees",
        "Heaps & priority queues": "Heaps",
        "Graphs: BFS & DFS": "Graphs",
        "Topological sort, shortest paths & union-find": "Graphs",
        Greedy: "Greedy & backtracking",
        Backtracking: "Greedy & backtracking",
        "Dynamic programming": "Dynamic programming",
        "Bit manipulation": "Bit manipulation",
    },
    "Operating systems": "Operating systems",
    "Databases & SQL": {
        "Fundamentals & normalization": "Databases",
        "Transactions & concurrency": "Databases",
        "Indexing & performance": "Databases",
        "SQL query writing": "SQL",
        "NoSQL, MongoDB & Redis": "NoSQL",
        "Scaling: replication, sharding & operations": "Databases",
    },
    "Computer networks": "Computer networks",
    "OOP, SOLID & low-level design": {
        "OOP fundamentals": "OOP",
        "SOLID & design principles": "OOP",
        "Design patterns": "Design patterns",
        "LLD & machine-coding problems": "Low-level design",
    },
    "System design": "System design",
    Frontend: {
        JavaScript: "JavaScript",
        TypeScript: "TypeScript",
        React: "React",
        "Next.js & rendering": "Next.js",
        "Browser & web platform": "Web platform",
        "CSS & layout": "CSS",
        "Performance, accessibility & testing": "Web performance",
        "Machine coding": "Machine coding",
        "Frontend system design": "Frontend system design",
    },
    Backend: {
        "Node.js": "Node.js",
        "API design": "API design",
        Auth: "Authentication",
        "Caching & queues": "Caching & queues",
        "Concurrency & reliability": "Concurrency",
        "Java & Spring": "Java",
        Python: "Python",
    },
    "DevOps, cloud & SRE": {
        "Linux & shell": "Linux",
        Git: "Git",
        Docker: "Docker",
        Kubernetes: "Kubernetes",
        "CI/CD & deployment strategies": "CI/CD",
        "Infrastructure as code (Terraform)": "Terraform",
        "AWS core services": "AWS",
        "Observability, SRE & incident response": "Observability",
    },
    Mobile: { Android: "Android", iOS: "iOS", "Cross-platform": "Cross-platform apps" },
    "Data, ML & GenAI": {
        "Data engineering": "Data engineering",
        "ML fundamentals": "Machine learning",
        "Deep learning": "Deep learning",
        "LLMs & GenAI": "LLMs",
        "ML system design": "ML system design",
    },
    Security: {
        "Web vulnerabilities": "Web security",
        "Auth & sessions": "Authentication",
        Cryptography: "Cryptography",
        "Secure design & operations": "Security",
    },
    "Behavioural & HR": "Behavioural",
};

/** The skill a question tests. */
export function skillOf(question: Pick<BankQuestion, "topic" | "subtopic">): string {
    const names = SKILL_NAMES[question.topic];
    return typeof names === "string" ? names : (names[question.subtopic] ?? question.subtopic);
}

// Other ways people write the same skill
const ALIASES: Record<string, string> = { js: "javascript", ts: "typescript", k8s: "kubernetes", ml: "machinelearning", behavioral: "behavioural", networking: "computernetworks", llm: "llms" };

/** Two spellings of one skill have the same key: "Node.js", "node js" and "NodeJS". */
export function skillKey(name: string): string {
    const plain = name.toLowerCase().replace(/[^\p{L}\p{N}+#]/gu, "");
    const short = plain.length > 4 && plain.endsWith("js") ? plain.slice(0, -2) : plain;
    return ALIASES[short] ?? short;
}
