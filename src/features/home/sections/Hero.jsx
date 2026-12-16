import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { Container } from "../../../components/layout/Container";

export const Hero = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative flex min-h-[calc(100vh-5rem)] items-center overflow-hidden pb-16 pt-28 md:pb-20 lg:pt-24">
      <div className="pointer-events-none absolute left-1/2 top-20 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-blue-500/[0.07] blur-3xl lg:left-[72%]" />
      <Container className="relative z-10">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 xl:gap-20">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="w-full text-center lg:text-left"
          >
            <div className="home-hero-status mb-6 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Available for meaningful work
            </div>

            <h1 className="mb-5 max-w-3xl text-[2.55rem] font-bold leading-[1.02] sm:text-5xl md:text-6xl lg:text-[4.25rem] xl:text-[4.75rem]">
              <span className="mb-4 block text-xs font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400 sm:text-sm">
                Founder · software engineer · instructor
              </span>
              <span className="block text-slate-900 dark:text-white">
                Build useful systems.
              </span>
              <span className="home-hero-name block bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-500 bg-clip-text pb-1 text-transparent dark:from-cyan-300 dark:via-blue-400 dark:to-violet-400">
                Teach others to build them.
              </span>
            </h1>

            <motion.p
              initial={reduceMotion ? {} : { opacity: 0, y: 14 }}
              animate={reduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="mx-auto mb-7 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg lg:mx-0"
            >
              I help learners and teams move from beginner ideas to working
              products through practical engineering, thoughtful mentorship,
              and training in Python, AI/ML, C++, and embedded systems.
            </motion.p>

            <div className="mb-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/academy"
                className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 dark:bg-cyan-400 dark:text-slate-950 dark:shadow-cyan-400/10 dark:hover:bg-cyan-300"
              >
                Explore the academy
                <span className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
              </Link>
              <Link
                to="/projects"
                className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-5 py-3 text-sm font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800"
              >
                See my work
                <span className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500 lg:justify-start">
              <span className="rounded-full border border-slate-200 bg-white/70 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900/40">
                Python
              </span>
              <span className="rounded-full border border-slate-200 bg-white/70 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900/40">
                AI/ML
              </span>
              <span className="rounded-full border border-slate-200 bg-white/70 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900/40">
                C++
              </span>
              <span className="rounded-full border border-slate-200 bg-white/70 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900/40">
                Embedded systems
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative mx-auto w-full max-w-[31rem]"
          >
            <div className="relative mx-auto aspect-[0.92] w-full rounded-[2rem] border border-slate-200/80 bg-white/70 p-2.5 shadow-[0_30px_80px_-30px_rgba(37,99,235,0.45)] backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/70 dark:shadow-2xl dark:shadow-blue-950/40">
              <motion.div
                animate={reduceMotion ? {} : { rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-4 rounded-[2.4rem] border border-dashed border-blue-400/25 dark:border-cyan-400/20"
              />
              <div className="relative h-full overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-violet-500/20">
                <img
                  src="/images/profile_pics.jpg"
                  alt="Abdullahi Musliudeen"
                  width={576}
                  height={576}
                  decoding="async"
                  fetchpriority="high"
                  loading="eager"
                  className="h-full w-full object-cover object-[center_18%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/5 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-slate-950/75 p-4 text-left shadow-xl backdrop-blur-md sm:inset-x-5 sm:bottom-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">
                    Algorise Tech Explorers
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-200">
                    Practical learning, real projects, and systems thinking.
                  </p>
                </div>
              </div>
            </div>
            <motion.div
              initial={reduceMotion ? {} : { opacity: 0, y: 18, scale: 0.98 }}
              animate={reduceMotion ? {} : { opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.8, ease: "easeOut" }}
              className="always-dark mx-auto mt-7 grid max-w-lg grid-cols-3 divide-x divide-slate-700/70 rounded-2xl border border-slate-700/80 bg-slate-900/80 p-4 text-left shadow-lg shadow-slate-950/20"
            >
              <div className="pr-3">
                <p className="text-xl font-bold text-white">10+</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">Projects</p>
              </div>
              <div className="px-3">
                <p className="text-xl font-bold text-white">4</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">Focus areas</p>
              </div>
              <div className="pl-3">
                <p className="text-xl font-bold text-white">∞</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">Curiosity</p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
};
