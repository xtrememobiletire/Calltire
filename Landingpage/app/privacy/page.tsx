import type { Metadata } from "next";
import type { ReactNode } from "react";
import PageShell from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy | CALL TIRE Inc.",
  description: "What personal information CALL TIRE Inc. collects, how it is used, who it is shared with, and your choices.",
  alternates: {
    canonical: "/privacy",
  },
};

const CONTACT_EMAIL = "info@calltire.net";

const linkClass = "font-medium text-[var(--brand-primary)] underline underline-offset-2";

const SECTIONS: { title: string; body: ReactNode }[] = [
  {
    title: "Information we collect",
    body: (
      <ul>
        <li>
          <strong>When you book a service:</strong> your name, email, phone number, service address, preferred date and
          time, vehicle year, make, model and trim, and any notes you add.
        </li>
        <li>
          <strong>When you open a fleet account:</strong> company name, website, address, number of vehicles, the names,
          phone numbers and emails of your contacts, and an account password. Passwords are stored only in hashed form.
        </li>
        <li>
          <strong>When we do work for you:</strong> vehicle and driver details, service history, invoices, and the method
          and status of your payments.
        </li>
        <li>
          <strong>When we contact businesses about fleet services:</strong> business contact details, fleet size, and
          notes from our conversations.
        </li>
        <li>
          <strong>Technical information:</strong> our servers and service providers receive standard connection details
          such as your IP address and browser type.
        </li>
      </ul>
    ),
  },
  {
    title: "How we use it",
    body: (
      <>
        <ul>
          <li>To arrange, dispatch and complete the service you request, and to contact you about it.</li>
          <li>To find your service address on a map and send a technician to it.</li>
          <li>To run fleet accounts, send invoices and record payments.</li>
          <li>To talk to businesses about our fleet services.</li>
          <li>To keep our systems secure and fix errors.</li>
          <li>To meet legal, tax and accounting duties.</li>
        </ul>
        <p>
          If you are in the United Kingdom, we rely on these legal grounds: performing our contract with you, our
          legitimate interests in running and promoting our business, and our legal obligations.
        </p>
      </>
    ),
  },
  {
    title: "Who we share it with",
    body: (
      <>
        <ul>
          <li>
            <strong>Technicians and contractors:</strong> the person sent to your job, who may be an independent
            contractor, receives your name, phone number, service address and vehicle details.
          </li>
          <li>
            <strong>Your fleet:</strong> if your vehicle is on a fleet account, its managers can see the service record.
          </li>
          <li>
            <strong>Service providers:</strong> companies that host our website, media and database, look up addresses
            (Mapbox), deliver images and video (Cloudinary), send email (Google), and report errors in our customer
            portal (Sentry).
          </li>
          <li>
            <strong>Authorities and advisers:</strong> when the law requires it, or to protect our legal rights.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Cookies and browser storage",
    body: (
      <>
        <p>
          This website does not use advertising or analytics cookies. It saves your light or dark display choice in your
          browser until you close the tab.
        </p>
        <p>
          If you sign in to our customer portal, we use a cookie to keep you signed in. The portal also uses error
          monitoring, which can record how pages were used with text and media hidden.
        </p>
      </>
    ),
  },
  {
    title: "Where your information is handled",
    body: (
      <p>
        We serve customers in Canada, the United States and the United Kingdom. Your information may be stored or
        accessed in a country other than your own, where privacy laws can differ.
      </p>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <p>
        We keep booking, account and invoice records for as long as we need them to provide our services, resolve
        disputes, and meet legal, tax and accounting duties.
      </p>
    ),
  },
  {
    title: "Your choices and rights",
    body: (
      <>
        <p>
          You can ask us for a copy of your information, or ask us to correct or delete it. You can also ask us to stop
          contacting you about our services. Depending on where you live, you may have further rights, such as objecting
          to or limiting how we use your information.
        </p>
        <p>
          Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
            {CONTACT_EMAIL}
          </a>{" "}
          to make a request. We may need to confirm your identity first, and we may have to keep some records by law.
        </p>
        <p>
          You can also complain to your privacy regulator. In Canada this is the Office of the Privacy Commissioner, and
          in the United Kingdom it is the Information Commissioner&apos;s Office.
        </p>
      </>
    ),
  },
  {
    title: "Changes to this policy",
    body: <p>If we change this policy, we will post the new version here and update the date at the top.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <PageShell>
      <article className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20 sm:pb-28 text-zinc-700 dark:text-zinc-300">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-white">Privacy Policy</h1>
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">Last updated: December 24, 2026</p>
        <p className="mt-6 text-base leading-relaxed">
          This policy explains how CALL TIRE Inc. handles personal information when you use calltire.net, book a service,
          or hold an account with us.
        </p>
        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="mt-10 space-y-3 text-base leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_strong]:text-zinc-900 dark:[&_strong]:text-white"
          >
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">{section.title}</h2>
            {section.body}
          </section>
        ))}
        <section className="mt-10 space-y-3 text-base leading-relaxed">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">Contact</h2>
          <p>
            CALL TIRE Inc.,{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
              {CONTACT_EMAIL}
            </a>
          </p>
        </section>
      </article>
    </PageShell>
  );
}
