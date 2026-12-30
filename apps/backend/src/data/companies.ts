/**
 * Companies a candidate can practise for, and what Zara knows about them.
 *
 * `looksFor` comes from what each company publishes about its hiring or values, and from
 * candidates' reports where it says "candidates report". Keep it to things that can be
 * checked: Zara repeats none of it as fact, she uses it to choose what to ask about.
 * The app's list (apps/frontend/data/companies.ts) has the same names.
 */
export interface Company {
    name: string;
    /** How the question bank names this company, when that is more than `name`. */
    tags?: string[];
    looksFor: string;
    /** Products and situations its questions can be set in. */
    world: string;
}

export const COMPANIES: readonly Company[] = [
    {
        name: "Amazon",
        tags: ["Amazon", "AWS"],
        // amazon.jobs/content/en/how-we-hire/sde-iii-interview-prep
        looksFor: "its Leadership Principles (such as customer obsession, ownership, dive deep, and learn and be curious), shown with real past situations, what the candidate did personally, and results in numbers",
        world: "a huge online shop with carts, orders, stock, warehouses and deliveries, big sale days, product search and recommendations, and AWS cloud services",
    },
    {
        name: "Google",
        tags: ["Google", "YouTube"],
        // rework.withgoogle.com, "A guide to structured interviewing"
        looksFor: "how the candidate thinks: asking clarifying questions, saying assumptions out loud, explaining time and space trade-offs, plus role knowledge, leadership without a title and comfort with unclear problems",
        world: "web search, maps, email, video on YouTube, Android, ads, and documents that many people edit at once, for billions of users",
    },
    {
        name: "Microsoft",
        // careers.microsoft.com, "Technical interviewing"
        looksFor: "how the candidate approaches a problem and adapts, a growth mindset (what they learned from mistakes and feedback), respect, integrity and accountability",
        world: "Windows, Office documents, Teams calls and chat, Azure cloud services, GitHub and developer tools, for people and large companies",
    },
    {
        name: "Meta",
        tags: ["Meta", "Facebook", "Instagram", "WhatsApp"],
        // metacareers.com/culture
        looksFor: "solving problems quickly and correctly, design decisions for products or systems, and its values: move fast, focus on long-term impact, be direct and respect your colleagues",
        world: "news feeds, likes and comments, photo and video sharing on Instagram, messaging on WhatsApp, and ads, for billions of users",
    },
    {
        name: "Apple",
        // apple.com/careers/us
        looksFor: "attention to detail, a high bar for quality, working closely across teams, and care for privacy and accessibility",
        world: "iPhone, Mac and Watch apps, the App Store, iCloud sync, battery life and memory on a device, and keeping personal data private",
    },
    {
        name: "Netflix",
        // jobs.netflix.com/culture
        looksFor: "good judgement without being told what to do, ownership, giving and taking candid feedback, and putting people over process",
        world: "video streaming to many devices, start-up time and buffering, recommendations, encoding, and services that must stay up when others fail",
    },
    {
        name: "Uber",
        tags: ["Uber", "Uber Eats"],
        // uber.com/careers/values
        looksFor: "judgement on difficult trade-offs, making complex things simple, energy to get things done, and standing for safety",
        world: "matching riders with drivers in real time, live maps and locations, arrival times, prices that change with demand, trips and payments, and food delivery",
    },
    {
        name: "Airbnb",
        // careers.airbnb.com/life-at-airbnb
        looksFor: "its core values: champion the mission, be a host (caring, open and encouraging), embrace the adventure, and be a cereal entrepreneur (resourceful)",
        world: "searching for homes by place and date, booking calendars without double bookings, hosts and guests, reviews, photos and payments in many currencies",
    },
    {
        name: "LinkedIn",
        // careers.linkedin.com/culture-and-values
        looksFor: "putting members first, being open, honest and constructive, demanding excellence, taking intelligent risks and acting like an owner",
        world: "professional profiles, connections and who-knows-whom, a feed, job search and matching, messages and notifications",
    },
    {
        name: "Stripe",
        // Its operating principles; the rounds are from candidates' reports
        looksFor: "users first, care and craft, urgency and focus; candidates report practical work over puzzles, with readable code, careful API design, error handling and tests",
        world: "payment APIs that developers build on, retries that must never charge twice, webhooks, refunds, fraud checks and exact money amounts",
    },
    {
        name: "OpenAI",
        // openai.com/interview-guide
        looksFor: "well-designed solutions, high-quality code, good performance and test coverage, plus collaboration, clear communication, openness to feedback and interest in its mission",
        world: "chat with a language model, streaming answers, an API with rate limits and usage billing, running models on many GPUs, safety checks and evaluations",
    },
    {
        name: "Atlassian",
        // atlassian.com/company/careers/resources/interviewing/engineering
        looksFor: "its values, which get their own interview: being open even in difficult conversations, balance, caring for the customer, playing as a team and being the change you seek",
        world: "tracking work and issues in Jira, team documents in Confluence that many people edit, permissions, notifications, and apps for teams of very different sizes",
    },
    {
        name: "Flipkart",
        // Candidates' reports; values as listed by InterviewBit
        looksFor: "customer first, ownership and bias for action; candidates report a machine coding round, where a clean class design that is easy to extend matters most",
        world: "online shopping in India: big sale days with sudden traffic, carts, orders, stock, sellers, prices, cash on delivery and deliveries to small towns",
    },
    {
        name: "Swiggy",
        tags: ["Swiggy", "Swiggy Instamart"],
        // Candidates' reports
        looksFor: "candidates report a machine coding round and a low-level design round: classes, how they relate, and code that is easy to extend, next to data structures",
        world: "food and grocery delivery: restaurants and menus, orders, assigning delivery partners, live tracking, arrival times, and the rush at lunch and dinner",
    },
    {
        name: "Razorpay",
        // razorpay.com/blog, "Setting A-teams through values-driven interviews"
        looksFor: "its values, such as customer first, autonomy and ownership, and transparency; candidates report data structures, low-level design and system design rounds",
        world: "online payments for Indian businesses: UPI, cards and net banking, payment links, settlements, refunds, retries and failures at a bank",
    },
    {
        name: "PhonePe",
        // Candidates' reports
        looksFor: "candidates report machine coding first, where modular, tested code matters more than clever algorithms, then problem solving and system design",
        world: "UPI payments on a phone: sending money, QR codes in shops, transaction status, a wallet, rewards, notifications and very high traffic",
    },
];

const plain = (name: string) => name.trim().toLowerCase();

export const findCompany = (name: string): Company | undefined => COMPANIES.find((c) => plain(c.name) === plain(name));

/** True when a bank question's companies, like "Canva (Jun 2025)", include this one. */
export function isAskedAt(companies: readonly string[], name: string): boolean {
    const tags = (findCompany(name)?.tags ?? [name]).map(plain);
    return companies.some((c) => tags.includes(plain(c.replace(/\s*\([^)]*\)$/, ""))));
}

/** What Zara is told about the company when she writes a question herself. */
export function companyBrief(name: string): string {
    const company = findCompany(name);
    return [
        `The candidate is preparing for an interview at "${name}".`,
        company && `What it looks for: ${company.looksFor}.`,
        company && `What it works on: ${company.world}.`,
        `Ask the kind of question that company is known for, set in ${company ? "one of those situations" : "its products or scale"}. A behavioural question should test one thing it looks for.`,
        "Never claim it is a real question from that company, and don't invent facts about it.",
    ].filter(Boolean).join(" ");
}
