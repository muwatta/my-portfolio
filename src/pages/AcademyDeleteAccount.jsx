import { Link } from "react-router-dom";
import Seo from "../components/seo/Seo";
import { ACADEMY } from "../data/academy";

const SUPPORT_EMAIL = "abdullahimusliudeen@gmail.com";
const DELETION_REQUEST_HREF = `mailto:${SUPPORT_EMAIL}?subject=ATE%20account%20deletion%20request`;

export default function AcademyDeleteAccount() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Seo
        title={`Delete your account | ${ACADEMY.name}`}
        description="How to delete your Algorise Tech Explorers Academy account or request deletion if you cannot sign in."
        path="/academy/delete-account"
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
            Account and data
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-50">
            Delete your account
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
            You can delete your Algorise Tech Explorers Academy account from
            your profile, or request help if you cannot sign in.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            Delete it in the app
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Sign in, open{" "}
            <Link
              to="/academy/profile"
              className="font-semibold text-cyan-800 underline underline-offset-4 dark:text-cyan-300"
            >
              Profile
            </Link>
            , then use the “Delete your account” section. You will need to
            confirm your current password and acknowledge that deletion is
            permanent.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            If you cannot sign in
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Email us from the address associated with your account. Include
            your name and account email so we can verify the request. Do not
            send your password.
          </p>
          <a
            href={DELETION_REQUEST_HREF}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-cyan-800 px-4 text-sm font-semibold text-white hover:bg-cyan-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 dark:bg-cyan-700 dark:hover:bg-cyan-600 dark:focus-visible:ring-offset-slate-900"
          >
            Email an account deletion request
          </a>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            We typically respond the same day. Requests that need additional
            identity verification may take longer.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            What deletion does
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            When deletion completes, we remove your sign-in account and
            profile, course enrollment, personal lesson and project progress,
            practice and exam attempts, assignment submissions, and files or
            voice notes stored for your account.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Shared Academy content needed by other learners may remain. If you
            authored staff content, it can remain with its author reference
            removed. A restricted deletion-operation record keeps the account
            ID, status, timestamps, and any failure reason; the application
            currently defines no expiry period for that record. Supabase
            backup retention is controlled by the service plan and is not
            specified in this application.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            While an account is active, uploaded assignment files are scheduled
            for removal after 14 days; submission records remain until account
            deletion. Voice-note audio and detailed learning-session events
            have a 14-day cleanup window. Live text messages have no age-based
            cleanup and may remain until an administrator removes them.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Offline downloads, drafts, and queued work are stored on your
            device. Account deletion also clears this local account data when
            your browser permits it; you can remove it earlier from the
            Academy&apos;s offline downloads controls or your browser storage
            settings.
          </p>
        </section>
      </main>
    </div>
  );
}
