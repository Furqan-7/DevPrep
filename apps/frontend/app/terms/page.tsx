import type { Metadata } from "next";
import Link from "next/link";
import { Email, LegalPage, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use · DevPrep",
  description: "The rules for using DevPrep: who can use it, what its AI feedback is worth, and who owns what you say and write.",
  alternates: { canonical: "/terms" },
};

const SHORT = [
  "You have to be 18 or older to use DevPrep.",
  "Zara is an AI. Her feedback can be wrong, and it's practice, not a promise of a job.",
  "What you say, write and upload stays yours.",
  "DevPrep is free for now, with a daily limit.",
];

const SECTIONS: LegalSection[] = [
  {
    title: "About these terms",
    body: (
      <>
        <p>DevPrep is an AI mock interview app, built and run by Furqan. These terms are the agreement between you and DevPrep.</p>
        <p>
          By creating an account or using DevPrep you accept them, together with the <Link href="/privacy">Privacy Policy</Link>. If you don&apos;t agree, please don&apos;t use DevPrep.
        </p>
      </>
    ),
  },
  {
    title: "Who can use DevPrep",
    body: (
      <ul>
        <li>
          <strong>You have to be 18 or older.</strong> The AI services behind DevPrep ask for this too.
        </li>
        <li>Use your own email address, and keep one account for yourself.</li>
        <li>Keep your password private. If you think somebody else is using your account, change your password and tell us.</li>
      </ul>
    ),
  },
  {
    title: "Zara and her feedback are AI",
    body: (
      <>
        <p>Zara isn&apos;t a person. The questions, feedback, scores, code reviews and cover letters in DevPrep are written by AI. They can be wrong or incomplete, so check anything important yourself.</p>
        <p>They are there to help you practice. A score doesn&apos;t say whether a company will hire you, and we don&apos;t promise you an interview, a job or any other result.</p>
      </>
    ),
  },
  {
    title: "Company interviews",
    body: (
      <p>
        An interview &ldquo;in Amazon style&rdquo; is practice that we put together ourselves. Its questions aren&apos;t the company&apos;s own. DevPrep isn&apos;t connected with any company it names, and none of them has approved it. Their
        names and logos belong to them.
      </p>
    ),
  },
  {
    title: "What you say and write",
    body: (
      <>
        <p>
          It stays yours. You allow us to store it, and to pass it on to the services that run DevPrep, so that Zara can interview you and you get your feedback. The <Link href="/privacy">Privacy Policy</Link> says which services these are.
        </p>
        <p>Only share what you&apos;re allowed to share: no secrets of an employer, no private details of other people, and no questions that you promised a company to keep to yourself.</p>
        <p>When you share a report or your profile, anyone who has the link can open it until you turn it off.</p>
      </>
    ),
  },
  {
    title: "Fair use",
    body: (
      <>
        <p>Please don&apos;t:</p>
        <ul>
          <li>use DevPrep to cheat in a real interview or exam;</li>
          <li>open accounts, interviews or reports of other people, look for ways to break in, or overload DevPrep;</li>
          <li>get around the limits, for example with several accounts or with scripts;</li>
          <li>sell DevPrep, or copy its questions in bulk;</li>
          <li>use it for anything illegal, hateful or harmful.</li>
        </ul>
        <p>We can limit, pause or close an account that does any of this.</p>
      </>
    ),
  },
  {
    title: "Price and limits",
    body: (
      <p>
        DevPrep is free during early access. There is a limit to how many interviews you can do in a day, and it can change. If we add paid plans, we&apos;ll tell you first. You&apos;ll never be charged for something you didn&apos;t choose to buy.
      </p>
    ),
  },
  {
    title: "Changes and breaks",
    body: <p>DevPrep is new. It will change, it can be down, and an interview can break off. If we ever stop offering DevPrep, we&apos;ll say so on the website beforehand, so that you can get your data first.</p>,
  },
  {
    title: "Leaving",
    body: <p>You can delete your account in Settings at any time. Your data is then deleted too, as the Privacy Policy describes.</p>,
  },
  {
    title: "What we're responsible for",
    body: (
      <p>
        DevPrep comes as it is, without guarantees. As far as the law allows, we aren&apos;t responsible for indirect losses, such as a missed job or lost work, that come from using DevPrep or from not being able to use it. Nothing in these
        terms takes away rights that the law gives you.
      </p>
    ),
  },
  {
    title: "Which law applies",
    body: <p>The laws of India apply to these terms. If the law of the country you live in protects you better, you keep that protection.</p>,
  },
  {
    title: "Changes to these terms",
    body: <p>When we change these terms, the date at the top changes too. We&apos;ll tell you about important changes on the website or by email before they apply.</p>,
  },
  {
    title: "Contact",
    body: (
      <p>
        Questions about these terms? Write to <Email />.
      </p>
    ),
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms of Use" updated="January 1, 2027" short={SHORT} sections={SECTIONS} />;
}
