import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAlertCircle,
  FiAward,
  FiCheckCircle,
  FiPrinter,
  FiRefreshCw,
} from "react-icons/fi";
import { getAcademyMyCertificates } from "../lib/academy";

export default function AcademyCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setState("loading");
    setError("");

    getAcademyMyCertificates()
      .then((result) => {
        if (!active) return;
        if (result.error) {
          setError(result.error.message || "Please try again.");
          setState("error");
          return;
        }
        setCertificates(result.data ?? []);
        setState("ready");
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError.message || "Please try again.");
        setState("error");
      });

    return () => {
      active = false;
    };
  }, [retry]);

  return (
    <div id="academy-certificates-print-area" className="space-y-6">
      <header className="academy-certificates-screen-only flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-cyan-50 text-2xl text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200">
            <FiAward aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-800 dark:text-cyan-300">
              Algorise Tech Explorers
            </p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              My certificates
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Your course achievements, ready to print or save as PDF. A
              certificate is awarded after a final project earns at least 70
              out of 100.
            </p>
          </div>
        </div>
        {state === "ready" && certificates.length > 0 && (
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            <FiCheckCircle aria-hidden="true" />
            {certificates.length}{" "}
            {certificates.length === 1 ? "certificate" : "certificates"}
          </span>
        )}
      </header>

      {state === "loading" && (
        <div
          role="status"
          className="academy-certificates-screen-only rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          Loading your certificates...
        </div>
      )}
      {state === "error" && (
        <div
          role="alert"
          className="academy-certificates-screen-only flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <FiAlertCircle
              className="mt-0.5 shrink-0 text-lg"
              aria-hidden="true"
            />
            <p>Certificates could not be loaded. {error}</p>
          </div>
          <button
            type="button"
            onClick={() => setRetry((attempt) => attempt + 1)}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-red-300 px-4 py-2 font-semibold hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/50 sm:self-auto"
          >
            <FiRefreshCw aria-hidden="true" />
            Try again
          </button>
        </div>
      )}
      {state === "ready" && certificates.length === 0 && (
        <div className="academy-certificates-screen-only rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-2xl text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            <FiAward aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold">
            Your first certificate is within reach
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
            Complete your course lessons, submit the final project, and earn at
            least 70/100 to receive your certificate.
          </p>
          <Link
            to="/academy/capstone"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#090f29] px-4 py-2 text-sm font-bold text-white hover:bg-[#14244f]"
          >
            View final project
          </Link>
        </div>
      )}
      {state === "ready" && certificates.length > 0 && (
        <div className="academy-certificates-grid grid gap-6">
          {certificates.map((certificate) => (
            <article
              key={certificate.id}
              className="academy-certificate relative mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border-2 border-[#00a9e8] bg-white text-center text-slate-900 shadow-lg print:break-inside-avoid print:rounded-none print:shadow-none"
            >
              <div className="bg-[#090f29] px-5 py-4 sm:py-5">
                <img
                  src="/images/academy-certificate-logo.png"
                  alt="Algorise Tech Explorers"
                  className="mx-auto h-auto w-52 max-w-full"
                />
              </div>
              <div className="relative px-5 py-7 sm:px-10 sm:py-9">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#090f29] via-[#00a9e8] to-[#090f29]" />
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-800">
                  Course achievement
                </p>
                <h2 className="mt-2 font-serif text-3xl font-extrabold leading-tight text-[#090f29] sm:text-4xl">
                  Certificate of Achievement
                </h2>
                <p className="mt-5 text-sm text-slate-600">
                  This certificate is proudly presented to
                </p>
                <p className="mx-auto mt-2 max-w-2xl break-words border-b-2 border-[#00a9e8] pb-3 text-2xl font-bold text-[#090f29] sm:text-3xl">
                  {certificate.student_name}
                </p>
                <p className="mt-5 text-sm text-slate-600">
                  for successfully completing the final project for
                </p>
                <h3 className="mx-auto mt-2 max-w-3xl break-words text-xl font-extrabold text-[#090f29] sm:text-2xl">
                  {certificate.course_title}
                </h3>
                <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-cyan-50 px-4 py-2 text-sm font-bold text-[#090f29]">
                  <FiCheckCircle
                    className="text-cyan-700"
                    aria-hidden="true"
                  />
                  Final project score: {certificate.score}/100
                </div>
                <div className="mx-auto mt-7 max-w-xs border-t border-slate-300 pt-3">
                  <img
                    src="/images/academy-director-signature.png"
                    alt="Signature of Abdullahi Oladipupo Musliudeen"
                    className="mx-auto h-14 w-56 object-contain"
                  />
                  <p className="mt-1 text-sm font-bold text-[#090f29]">
                    Abdullahi Oladipupo Musliudeen
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-600">
                    Director, Algorise Tech Explorers
                  </p>
                </div>
                <div className="mx-auto mt-6 flex max-w-2xl flex-col justify-center gap-2 rounded-xl bg-[#f1f8fc] px-4 py-3 text-xs text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-10">
                  <p>
                    <span className="font-semibold text-slate-800">Issued</span>{" "}
                    <time dateTime={certificate.issued_at}>
                      {new Date(certificate.issued_at).toLocaleDateString()}
                    </time>
                  </p>
                  <p className="break-all">
                    <span className="font-semibold text-slate-800">
                      Certificate No.
                    </span>{" "}
                    <span className="font-bold tracking-wide text-[#090f29]">
                      {certificate.certificate_number}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="academy-certificates-screen-only mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#090f29] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#14244f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600"
                >
                  <FiPrinter aria-hidden="true" />
                  Print or save as PDF
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
