import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiAward, FiPrinter } from "react-icons/fi";
import { getAcademyMyCertificates } from "../lib/academy";

export default function AcademyCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    getAcademyMyCertificates().then((result) => {
      if (!mounted) return;
      setCertificates(result.data ?? []);
      setError(result.error?.message ?? "");
      setState(result.error ? "error" : "ready");
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
          Algorise Tech Explorers
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">My certificates</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Certificates are issued automatically after a final project earns at
          least 70 out of 100.
        </p>
      </header>
      {state === "loading" && <p role="status">Loading your certificates...</p>}
      {state === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
          Certificates could not be loaded. {error}
        </p>
      )}
      {state === "ready" && certificates.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
          <FiAward className="mx-auto text-3xl text-slate-400" aria-hidden="true" />
          <p className="mt-3 font-semibold">No certificates yet.</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Finish a course, submit its final project, and earn 70/100 or more.
          </p>
          <Link to="/academy/capstone" className="mt-4 inline-flex font-bold text-cyan-700 dark:text-cyan-300">
            View final projects
          </Link>
        </div>
      )}
      <div className="grid gap-5">
        {certificates.map((certificate) => (
          <article
            key={certificate.id}
            className="relative overflow-hidden rounded-2xl border-4 border-[#00a9e8] bg-white text-center text-slate-900 shadow-lg print:break-inside-avoid print:rounded-none print:shadow-none"
          >
            <div className="bg-[#090f29] px-5 py-4">
              <img
                src="/images/academy-certificate-logo.png"
                alt="Algorise Tech Explorers"
                className="mx-auto h-auto w-52 max-w-full"
              />
            </div>
            <div className="px-5 py-7 sm:px-10 sm:py-9">
              <div className="mx-auto mb-6 h-1 w-20 rounded-full bg-[#00a9e8]" />
              <h2 className="text-3xl font-serif font-extrabold text-[#090f29] sm:text-4xl">
                Certificate of Achievement
              </h2>
              <p className="mt-5 text-sm text-slate-600">
                This certificate is proudly presented to
              </p>
              <p className="mx-auto mt-2 max-w-2xl border-b-2 border-[#00a9e8] pb-3 text-2xl font-bold text-[#090f29] sm:text-3xl">
                {certificate.student_name}
              </p>
              <p className="mt-5 text-sm text-slate-600">
                for successfully completing the final project for
              </p>
              <h3 className="mt-2 text-xl font-extrabold text-[#090f29]">
                {certificate.course_title}
              </h3>
              <p className="mt-4 text-sm font-semibold text-slate-700">
                Final project score: {certificate.score}/100
              </p>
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
              <div className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-x-10 gap-y-2 rounded-xl bg-[#f1f8fc] px-4 py-3 text-xs text-slate-600 print:bg-slate-50">
                <p>
                  Issued {new Date(certificate.issued_at).toLocaleDateString()}
                </p>
                <p className="break-all font-semibold tracking-wide text-[#090f29]">
                  Certificate No. {certificate.certificate_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#090f29] px-4 py-2 text-sm font-bold text-white hover:bg-[#14244f] print:hidden"
              >
                <FiPrinter aria-hidden="true" />
                Print or save as PDF
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
