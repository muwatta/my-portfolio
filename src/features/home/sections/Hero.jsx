import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { Container } from "../../../components/layout/Container";

export const Hero = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative flex min-h-[calc(100vh-5rem)] items-center overflow-hidden pb-16 pt-32 lg:pt-28">
      <Container className="relative z-10">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="w-full text-center lg:text-left"
          >
            <div className="home-hero-status mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-cyan-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Available for meaningful work
            </div>

            <h1 className="mb-6 max-w-3xl text-4xl font-bold leading-[1.05] md:text-6xl lg:text-7xl">
              <span className="mb-4 block text-base font-semibold uppercase tracking-[0.16em] text-slate-400 md:text-lg">
                Founder · software engineer · instructor
              </span>
              <span className="block text-slate-900 dark:text-white">
                Build useful systems.
              </span>
              <span className="home-hero-name block bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                Teach others to build them.
              </span>
            </h1>

            <motion.p
              initial={reduceMotion ? {} : { opacity: 0, y: 14 }}
              animate={reduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="mx-auto mb-8 max-w-xl text-lg leading-relaxed text-slate-400 lg:mx-0"
            >
              I help learners and teams move from beginner ideas to working
              products through practical engineering, thoughtful mentorship,
              and training in Python, AI/ML, C++, and embedded systems.
            </motion.p>

            <div className="mb-6 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/academy"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-cyan-300"
              >
                Explore the academy <span aria-hidden="true">→</span>
              </Link>
              <Link
                to="/projects"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
              >
                See my work <span aria-hidden="true">↗</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-slate-500 lg:justify-start">
              <span className="rounded-full border border-slate-700 bg-slate-900/40 px-2.5 py-1">
                Python
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900/40 px-2.5 py-1">
                AI/ML
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900/40 px-2.5 py-1">
                C++
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900/40 px-2.5 py-1">
                Embedded systems
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative w-full max-w-lg"
          >
            <div className="relative mx-auto aspect-[0.92] w-full rounded-[2rem] border border-white/10 bg-slate-900/70 p-3 shadow-2xl shadow-blue-950/40 backdrop-blur-sm">
              <motion.div
                animate={reduceMotion ? {} : { rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-5 rounded-[2.4rem] border border-dashed border-cyan-400/20"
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
                  className="h-full w-full object-cover object-[center_20%] opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                <div className="absolute inset-x-5 bottom-5 rounded-2xl border border-white/15 bg-slate-950/75 p-4 text-left backdrop-blur-md">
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
