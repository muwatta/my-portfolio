import { motion } from "framer-motion";
import { SectionHeader } from "../../../components/ui/SectionHeader";
import { Container } from "../../../components/layout/Container";
import { technicalSkills, skillCategories } from "../../../data";

export const Skills = () => (
  <section id="skills" className="py-16 md:py-24 lg:py-28">
    <Container size="lg">
      <SectionHeader
        title="Technical"
        highlight="Expertise"
        subtitle="A practical toolkit, applied across the systems and products I build."
        className="mb-10 md:mb-12"
      />

      <div className="mb-8 flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 sm:p-7 lg:mb-10 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <div className="shrink-0 lg:max-w-56">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
            Core toolkit
          </p>
          <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
            Technical focus
          </h3>
        </div>
        <ul className="flex flex-wrap gap-2.5 lg:justify-end">
          {technicalSkills.map((skill) => (
            <li
              key={skill}
              className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {skill}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 xl:gap-6">
        {skillCategories.map((category, index) => (
          <motion.article
            key={category.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, delay: (index % 3) * 0.06 }}
            className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white/90 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-950/5 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-blue-800 dark:hover:shadow-black/20 sm:p-6 lg:p-7"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 font-mono text-sm font-bold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            <h3 className="text-xl font-bold leading-snug text-slate-900 dark:text-white lg:text-[1.35rem]">
              {category.title}
            </h3>
            <p className="mt-3 min-h-[3.5rem] text-sm leading-6 text-slate-600 dark:text-slate-300">
              {category.description}
            </p>

            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Technologies & methods
              </p>
              <ul className="flex flex-wrap gap-2">
                {category.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold leading-4 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto pt-6">
              <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-950/60">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Applied in
                </p>
                <p className="mt-1.5 text-xs font-medium leading-5 text-slate-700 dark:text-slate-300">
                  {category.evidence}
                </p>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </Container>
  </section>
);
