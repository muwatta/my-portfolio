import { Link } from "react-router-dom";
import Seo from "../components/seo/Seo";
import { ACADEMY } from "../data/academy";

const SUPPORT_EMAIL = "abdullahimusliudeen@gmail.com";

export default function AcademyPrivacy() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Seo
        title={`Privacy policy | ${ACADEMY.name}`}
        description={`What ${ACADEMY.name} collects, how it is used, and how to request account deletion.`}
        path="/academy/privacy"
      />
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Link
            to="/academy/"
            className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <img
              src="/images/ate-icon-192.png"
              alt=""
              width="32"
              height="32"
              className="h-8 w-8"
            />
            <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {ACADEMY.name}
            </span>
          </Link>
          <Link
            to="/academy/login"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-600 hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:text-slate-300 dark:hover:text-cyan-300"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-800 dark:text-cyan-300">
            Algorise Tech Explorers Academy
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-50">
            Privacy policy
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Last updated: December 20, 2026
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            Information used by the Academy
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
            <li>
              Account and authentication details, such as your email address,
              display name, registration number, school, and course.
            </li>
            <li>
              Learning records, including lesson progress, quiz and exam
              attempts, submitted code and files, scores, and feedback.
            </li>
            <li>
              For student safety, an administrator-reviewed age group,
              guardian-consent verification status, the administrator account
              that recorded it, and a timestamp confirming that the learner saw
              the classroom communication reminder. The Academy does not ask
              this feature to store a birth date or identity documents.
            </li>
            <li>
              If you use these features, Academy messages, class attendance,
              notifications, and voice notes.
            </li>
            <li>
              On your device, downloaded lessons and materials, drafts, code,
              cached app files, and work waiting to sync while offline.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            How information is processed
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Supabase processes Academy authentication, database records, and
            uploaded files on our behalf. Sign-in and registration may also use
            Cloudflare Turnstile for abuse prevention. The app loads fonts from
            Google Fonts, which receives standard connection information when
            your browser requests them. The app does not display advertisements
            or sell personal information.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Offline downloads and drafts are stored in browser storage on your
            device. Queued work is sent to the Academy when you reconnect.
            Account deletion removes server-side account records and requests
            removal of the associated local account data.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            School administrators review external guardian-consent records for
            under-13 accounts. Direct messages, live classroom participation,
            and voice notes remain disabled until that review is recorded and
            each feature is enabled. Account age classifications and consent
            verification records are removed when the account is deleted.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            Retention and deletion
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Personal progress, attempts, submissions, and account details are
            removed when account deletion completes. Some shared course
            materials may remain with their author attribution removed.
            Assignment attachments, voice-note audio, and detailed
            learning-session events have a 14-day cleanup window. Text messages
            do not have an automatic age-based cleanup period.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            A restricted account-deletion status record has no expiry period
            configured in the application. Retention of Supabase backups is
            governed by the service plan and is not set by this application.
          </p>
          <Link
            to="/academy/delete-account"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-cyan-800 underline underline-offset-4 hover:text-cyan-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:text-cyan-300 dark:hover:text-white"
          >
            Account deletion instructions
          </Link>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            Contact
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            For privacy questions, contact{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-semibold text-cyan-800 underline underline-offset-4 dark:text-cyan-300"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
