import type { Metadata } from "next";
import { Email, LegalPage, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy · DevPrep",
  description: "What DevPrep collects when you practice interviews with Zara, which services process it, and how to get or delete it.",
  alternates: { canonical: "/privacy" },
};

const SHORT = [
  "We never sell your data, and there are no ads or advertising cookies.",
  "We don't keep recordings of your voice, only the text of what you said.",
  "AI services process your answers, so please don't mention anything secret or sensitive.",
  "You can delete your interviews and your account yourself, at any time.",
];

const Ext = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

const SECTIONS: LegalSection[] = [
  {
    title: "Introduction",
    body: (
      <>
        <p>DevPrep is an AI mock interview app, built and run by Furqan. This policy says what we collect when you use it, why, who processes it for us, and what you can do about it.</p>
        <p>By creating an account or using DevPrep you agree to it. If you don&apos;t agree, please don&apos;t use DevPrep.</p>
      </>
    ),
  },
  {
    title: "Information we collect",
    body: (
      <>
        <h3>Your account and profile</h3>
        <ul>
          <li>Your name and email address</li>
          <li>Your password, stored only as a one-way hash (bcrypt) that we can&apos;t read back</li>
          <li>Your Google account ID, if you sign in with Google</li>
          <li>What you add to your profile and settings, such as your username, location, links, skills, target role and interview date</li>
        </ul>
        <h3>Your interviews</h3>
        <ul>
          <li>What you say into your microphone. It is turned into text, and we don&apos;t keep the recording.</li>
          <li>Your answers as text, and the conversation with Zara</li>
          <li>The role, level and company you picked, times, scores and feedback reports</li>
        </ul>
        <p>Your camera picture stays on your own device. It is never sent or recorded.</p>
        <h3>Other things you add</h3>
        <ul>
          <li>The text of your resume, job descriptions you paste, and cover letters written for you</li>
          <li>Job applications you track, with their links, notes and reminders</li>
          <li>Code you write in a coding interview or send in for a review, with its test results</li>
          <li>Messages you send us, with the page you were on and the name of your browser</li>
        </ul>
        <h3>Technical information</h3>
        <ul>
          <li>Your IP address, browser, device type and the page you came from, in server logs</li>
          <li>How often each page and feature is used per day, which isn&apos;t linked to you</li>
          <li>Details of errors in your browser, so that we can fix them</li>
        </ul>
      </>
    ),
  },
  {
    title: "How we use it",
    body: (
      <>
        <ul>
          <li>To run your interviews and to write your feedback</li>
          <li>To keep your account, your history and your progress</li>
          <li>To fix and improve DevPrep</li>
          <li>To email you about your account, for example to reset your password, and to send reminders that you asked for</li>
          <li>To keep DevPrep safe and to stop misuse</li>
        </ul>
        <p>
          <strong>We don&apos;t train AI models with your data.</strong> The AI services that we use have their own rules about this, and they aren&apos;t all the same. The next section says what they are.
        </p>
      </>
    ),
  },
  {
    title: "Services that process your data",
    body: (
      <>
        <p>DevPrep doesn&apos;t run on its own. These services process data for us, each of them only what it needs for its part:</p>
        <ul>
          <li>
            <strong>Google Gemini</strong> is the AI behind Zara. It gets the text of your answers, and your name, resume, job description or code when they are part of what you do. On the free version of its service, Google can use this text to improve
            its products, and people can read it after the link to our account was removed. On the paid version it doesn&apos;t do that. DevPrep can be on either of them, so please write and speak as if the free version is used. See{" "}
            <Ext href="https://ai.google.dev/gemini-api/terms">Google&apos;s terms</Ext>.
          </li>
          <li>
            <strong>Groq</strong> turns your voice into text. It doesn&apos;t train models with recordings and doesn&apos;t keep them by default. To fix errors or look into misuse it can keep a request for up to 30 days. See{" "}
            <Ext href="https://console.groq.com/docs/your-data">how Groq handles data</Ext>.
          </li>
          <li>
            <strong>Deepgram</strong> is Zara&apos;s voice. It gets the text that she says, which can include your first name and things you mentioned. It doesn&apos;t get your recordings. We ask Deepgram not to use this text to improve its models. See{" "}
            <Ext href="https://deepgram.com/privacy">Deepgram&apos;s privacy policy</Ext>.
          </li>
          <li>
            <strong>Neon</strong> hosts our database, with your account and everything that is saved in DevPrep. See <Ext href="https://neon.com/privacy-policy">Neon&apos;s privacy policy</Ext>.
          </li>
          <li>
            <strong>Vercel, Render and Railway</strong> host the website and our servers, so what you send to DevPrep passes through them.
          </li>
          <li>
            <strong>Google</strong> tells us your name, email address and account ID if you sign in with Google. We never see your Google password.
          </li>
          <li>
            <strong>Email and error reports.</strong> An email service delivers our emails to you. When something breaks, a description of the error can go to Sentry, without your answers, your resume or your password.
          </li>
        </ul>
        <p>
          <strong>Please don&apos;t mention anything secret or sensitive in an interview</strong>, such as passwords, bank details, health information or confidential work of an employer.
        </p>
        <p>
          You can also share some things yourself. Your profile is private until you turn sharing on. Then anyone with its link can see your name, username, role, level, location, links, scores, badges, streaks, the days you practiced, and your
          skills. A shared report shows its scores and feedback. Neither of them shows your email address or your answers, and you can turn both off again.
        </p>
      </>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <>
        <ul>
          <li>
            <strong>Your account, interviews and everything else you saved</strong>: until you delete it, or your account.
          </li>
          <li>
            <strong>Recordings of your voice</strong>: we don&apos;t keep them. They are only used to write down what you said.
          </li>
          <li>
            <strong>Server logs</strong>: for 90 days at most.
          </li>
        </ul>
        <p>When you delete something, it is removed from our database straight away. It can stay in backup copies for up to 30 days after that.</p>
      </>
    ),
  },
  {
    title: "We don't sell your data",
    body: <p>We don&apos;t sell, rent or trade your personal information, and we don&apos;t give it to advertisers or data brokers.</p>,
  },
  {
    title: "Cookies and browser storage",
    body: (
      <>
        <ul>
          <li>
            <strong>Staying signed in</strong>: your browser keeps a sign-in key for up to 7 days.
          </li>
          <li>
            <strong>Carrying on where you were</strong>: your browser remembers a few choices and drafts, such as your level and unfinished code.
          </li>
          <li>
            <strong>Signing in with Google</strong>: a cookie for up to 10 minutes, so that nobody else can finish your sign-in.
          </li>
        </ul>
        <p>We don&apos;t use advertising cookies or analytics services such as Google Analytics. If you clear your browser&apos;s storage, you have to sign in again.</p>
      </>
    ),
  },
  {
    title: "Security",
    body: (
      <>
        <ul>
          <li>Everything you send is encrypted on its way (HTTPS).</li>
          <li>Our servers check every request, so that only you can open your interviews, reports and files.</li>
          <li>Passwords are stored as hashes. Changing yours signs out your other devices.</li>
        </ul>
        <p>
          No website is completely safe. If you think that somebody got into your account, change your password and write to <Email />.
        </p>
      </>
    ),
  },
  {
    title: "Your rights",
    body: (
      <>
        <ul>
          <li>
            <strong>See</strong>: you can ask for a copy of everything we have about you.
          </li>
          <li>
            <strong>Correct</strong>: you can change your name and your profile yourself. To change your email address, write to us.
          </li>
          <li>
            <strong>Delete</strong>: you can delete single interviews in Reports, and your whole account in Settings.
          </li>
          <li>
            <strong>Object or ask</strong>: write to <Email />, also if you want us to do any of this for you.
          </li>
        </ul>
        <p>We answer within 30 days. Before we act on a request we may have to check that it really comes from you.</p>
      </>
    ),
  },
  {
    title: "Only for adults",
    body: (
      <p>
        DevPrep is only for people who are 18 or older. If you know of an account of somebody younger, please write to <Email />, and we will delete it.
      </p>
    ),
  },
  {
    title: "Other countries",
    body: (
      <>
        <p>DevPrep is run from India. The services in section 4 can process your data in other countries, such as the United States.</p>
        <p>
          We process your data because we need it to run the service that you signed up for, and, where the law asks for it, because you agreed. If you live in the European Economic Area, the United Kingdom or Switzerland, the law there gives you the
          right to see, correct, delete and take along your data, to object to how it is used, and to complain to your data protection authority.
        </p>
      </>
    ),
  },
  {
    title: "Changes to this policy",
    body: <p>When we change this policy, the date at the top changes too. We&apos;ll tell you about important changes on the website or by email before they apply.</p>,
  },
  {
    title: "Contact",
    body: (
      <p>
        Questions about your data? Write to <Email />.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" updated="January 1, 2027" short={SHORT} sections={SECTIONS} />;
}
