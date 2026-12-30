/**
 * The companies people can practise for on the Interviews page. The names match the backend's
 * list (apps/backend/src/data/companies.ts), which decides what Zara asks.
 */
export const COMPANIES = [
  { name: "Amazon", known: "Shopping, delivery and AWS", focus: ["Leadership Principles", "Data structures", "System design"] },
  { name: "Google", known: "Search, Maps and YouTube", focus: ["Thinking out loud", "Data structures", "System design"] },
  { name: "Microsoft", known: "Windows, Teams and Azure", focus: ["Growth mindset", "Data structures", "Low-level design"] },
  { name: "Meta", known: "Facebook, Instagram and WhatsApp", focus: ["Moving fast", "Data structures", "System design"] },
  { name: "Apple", known: "iPhone, Mac and iCloud", focus: ["Attention to detail", "Data structures", "Privacy"] },
  { name: "Netflix", known: "Video streaming", focus: ["Good judgement", "Honest feedback", "System design"] },
  { name: "Uber", known: "Rides, maps and food delivery", focus: ["Trade-offs", "Data structures", "System design"] },
  { name: "Airbnb", known: "Homes, hosts and bookings", focus: ["Core values", "Frontend", "System design"] },
  { name: "LinkedIn", known: "Profiles, jobs and messages", focus: ["Members first", "Frontend", "System design"] },
  { name: "Stripe", known: "Payments for developers", focus: ["Practical coding", "API design", "Users first"] },
  { name: "OpenAI", known: "ChatGPT and AI models", focus: ["Code quality", "System design", "Clear communication"] },
  { name: "Atlassian", known: "Jira and Confluence", focus: ["Team values", "Code design", "System design"] },
  { name: "Flipkart", known: "Online shopping in India", focus: ["Machine coding", "Low-level design", "System design"] },
  { name: "Swiggy", known: "Food and grocery delivery", focus: ["Machine coding", "Low-level design", "Data structures"] },
  { name: "Razorpay", known: "Payments for businesses", focus: ["Ownership", "Low-level design", "System design"] },
  { name: "PhonePe", known: "UPI payments", focus: ["Machine coding", "Data structures", "System design"] },
] as const;

export type Company = (typeof COMPANIES)[number];

/** Role slugs offered for every company, in the order they are listed. */
export const COMPANY_ROLES = ["data-structures-algorithms", "system-design", "frontend-engineer", "backend-engineer", "full-stack-developer", "behavioral-round"] as const;
