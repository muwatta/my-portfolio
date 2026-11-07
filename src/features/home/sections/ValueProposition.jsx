import { motion } from "framer-motion";
import { useInView } from "../../../hooks/useInView";
import { Container } from "../../../components/layout/Container";

export const ValueProposition = () => {
  const [ref, isInView] = useInView(0.2);

  return (
    <section className="always-dark border-y border-slate-800/60 bg-slate-900/35 py-20 md:py-28">
      <Container>
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          className="mb-12 max-w-3xl"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            Backend-first engineering
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">
            Engineering depth, explained clearly.
          </h2>
          <p className="mt-4 leading-relaxed text-slate-400">
            I build dependable backend systems and full-stack products: APIs,
            authentication, business workflows, data platforms, and responsive
            interfaces. My background in education strengthens how I understand
            users and explain complex systems.
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          className="grid gap-4 md:grid-cols-3"
        >
          <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-6">
            <span className="font-mono text-sm text-cyan-400">01</span>
            <h3 className="mb-2 mt-5 text-lg font-semibold text-white">
              Software Engineering
            </h3>
            <p className="text-slate-400">
              Web applications, APIs, and backend platforms for education,
              business, and operational workflows.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-6">
            <span className="font-mono text-sm text-cyan-400">02</span>
            <h3 className="mb-2 mt-5 text-lg font-semibold text-white">
              Product Delivery
            </h3>
            <p className="text-slate-400">
              From architecture and APIs to frontend delivery, deployment, and
              ongoing maintenance.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-6">
            <span className="font-mono text-sm text-cyan-400">03</span>
            <h3 className="mb-2 mt-5 text-lg font-semibold text-white">
              Supporting Expertise
            </h3>
            <ul className="space-y-1">
              {[
                "Arduino, ESP32, and Raspberry Pi",
                "Sensors, actuators, and cameras",
                "Python, computer vision, and IoT",
              ].map((item) => (
                <li
                  key={item}
                  className="text-slate-400 text-sm flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </Container>
    </section>
  );
};
