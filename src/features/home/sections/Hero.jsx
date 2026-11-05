import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { Container } from "../../../components/layout/Container";

export const Hero = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative flex min-h-0 items-center justify-center overflow-hidden pb-16 pt-28 lg:min-h-screen lg:pt-20">
      <Container className="relative z-10">
        <div className="grid items-center justify-items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="w-full text-center lg:text-left"
          >
            <div className="home-hero-status mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-sm text-cyan-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Algorise Tech Explorers • Mentorship & product building
            </div>

            <h1 className="mb-6 text-4xl font-bold leading-tight md:text-5xl lg:text-7xl">
              <span className="mb-2 block text-xl font-normal text-slate-400 md:text-2xl">
                Founder • Software Engineer • Instructor
              </span>
              <span className="home-hero-name bg-gradient-to-r from-white via-cyan-200 to-blue-400 bg-clip-text text-transparent">
                Learn by building
              </span>
            </h1>

            <motion.p
              initial={reduceMotion ? {} : { opacity: 0, y: 14 }}
              animate={reduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="mx-auto mb-8 max-w-xl text-lg leading-relaxed text-slate-400 lg:mx-0"
            >
              I help learners and teams move from beginner ideas to working
              products through practical training in Python, AI/ML, C++, and
              real-world software engineering.
            </motion.p>

            <div className="mb-6 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/academy"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-cyan-300"
              >
                Explore the Academy
              </Link>
              <Link
                to="/projects"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
              >
                View projects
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
            className="relative w-full max-w-md"
          >
            <div className="relative mx-auto aspect-square w-full">
              <motion.div
                animate={reduceMotion ? {} : { rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-slate-700/50"
              />
              <div className="absolute inset-4 rounded-full bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-purple-500/20 p-1">
                <img
                  src="/images/profile_pics.jpg"
                  alt="Abdullahi Musliudeen"
                  width={576}
                  height={576}
                  decoding="async"
                  fetchpriority="high"
                  loading="eager"
                  className="h-full w-full rounded-full object-cover object-[center_20%]"
                />
              </div>
            </div>
            <motion.div
              initial={reduceMotion ? {} : { opacity: 0, y: 18, scale: 0.98 }}
              animate={reduceMotion ? {} : { opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.8, ease: "easeOut" }}
              className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-700 bg-slate-900/70 p-4 text-left shadow-lg"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
                Why learners choose this path
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Practical lessons, guided projects, and systems thinking that
                helps students build confidence and ship work that matters.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
};
