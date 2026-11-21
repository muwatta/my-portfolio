import { Link } from "react-router-dom";
import {
  HiArrowDown,
  HiDownload,
  HiExternalLink,
  HiLocationMarker,
  HiMail,
  HiPhone,
} from "react-icons/hi";
import { Container } from "../components/layout/Container";
import Seo from "../components/seo/Seo";
import { PAGE_SEO } from "../data/pageSeo";

const skillGroups = [
  {
    name: "Frontend",
    items: [
      "React",
      "JavaScript",
      "TypeScript",
      "Next.js",
      "HTML5",
      "CSS3",
      "Tailwind CSS",
      "Vite",
    ],
  },
  {
    name: "Backend",
    items: ["Python", "Django", "Django REST Framework", "REST APIs"],
  },
  { name: "Databases", items: ["PostgreSQL", "MySQL", "Redis"] },
  {
    name: "Tools & infrastructure",
    items: ["Git", "GitHub", "Docker", "Linux", "Vercel", "Celery"],
  },
  {
    name: "Engineering practices",
    items: [
      "Component architecture",
      "Responsive design",
      "Authentication",
      "Role-based access",
      "API integration",
      "Testing",
    ],
  },
  { name: "Additional", items: ["Arduino", "AI integration"] },
];

const projects = [
  {
    name: "Madrasah LMS",
    subtitle: "Educational platform",
    href: "https://github.com/Muwatta/madrasah-lms",
    technologies: [
      "Django",
      "Django REST Framework",
      "React",
      "TypeScript",
      "PostgreSQL",
      "Redis",
      "Celery",
      "Docker",
    ],
    points: [
      "Built a learning management platform for Islamic educational institutions with role-based portals for administrators, teachers, students, parents, and board members.",
      "Developed assessment, automated grading, reporting, and student performance features.",
      "Integrated REST APIs and JWT authentication with multilingual Arabic and English interfaces and RTL support.",
      "Documented backend test coverage for core application modules.",
    ],
  },
  {
    name: "Solace Staff Cooperative",
    subtitle: "Financial management system",
    href: "https://github.com/Muwatta/ssc-cooperative-system",
    technologies: [
      "React",
      "TypeScript",
      "Django REST Framework",
      "PostgreSQL",
    ],
    points: [
      "Digitised cooperative financial operations, including member management, savings, and loan processing.",
      "Implemented multi-stage approvals, financial reporting, audit trails, and role-based access controls.",
      "Designed workflows to support accountability and financial transparency.",
    ],
  },
  {
    name: "AgroGuard",
    subtitle: "AI smart farming system",
    href: "https://github.com/Muwatta/agroguard",
    technologies: ["Python", "Flask", "AI", "Arduino", "JavaScript"],
    points: [
      "Developed an agricultural technology prototype combining computer vision and hardware automation.",
      "Implemented pest detection and a web-based monitoring dashboard.",
      "Integrated Arduino soil-moisture monitoring and automatic irrigation.",
    ],
  },
  {
    name: "Conference Ticket Generator",
    subtitle: "Ticketing application",
    href: "https://github.com/Muwatta/ticket-generator",
    technologies: ["React", "Vite", "Tailwind CSS", "Cloudinary"],
    points: [
      "Built a multi-step attendee flow with image uploads and ticket previews.",
      "Created reusable components and a responsive user interface.",
    ],
  },
];

const experience = [
  {
    title: "Founder & Lead Educator",
    organization: "Algorise Tech Explorers (ATE)",
    period: "Nigeria",
    points: [
      "Founded a technology education initiative introducing young people to programming and emerging technologies.",
      "Organised practical technology bootcamps for secondary school students.",
      "Designed beginner-friendly activities in web development, Python, Scratch, and hardware programming.",
      "Coordinated facilitators and supported students through practical projects.",
    ],
  },
  {
    title: "Arabic, Qur'an & Islamic Studies Educator",
    organization: "Educational institutions in Northern and Southern Nigeria",
    period: "4+ years",
    points: [
      "Taught Arabic language, Qur'an, and Islamic Studies across educational institutions.",
      "Developed instructional materials and structured learning activities.",
      "Mentored students and supported their academic development.",
    ],
  },
];

const SectionHeading = ({ eyebrow, title, id }) => (
  <div className="mb-5 flex items-end justify-between gap-4">
    <div>
      <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white"
      >
        {title}
      </h2>
    </div>
    <span aria-hidden="true" className="mb-1 h-px flex-1 bg-slate-200 dark:bg-slate-800" />
  </div>
);

const SkillPill = ({ children }) => (
  <span className="inline-flex rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
    {children}
  </span>
);

const BulletList = ({ items }) => (
  <ul className="space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
    {items.map((item) => (
      <li key={item} className="flex gap-2.5">
        <span
          aria-hidden="true"
          className="mt-[0.65rem] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"
        />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const ContactLink = ({ href, icon: Icon, children, external = false }) => (
  <a
    href={href}
    target={external ? "_blank" : undefined}
    rel={external ? "noopener noreferrer" : undefined}
    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.07] px-3 py-2 text-sm font-medium text-slate-100 transition hover:border-blue-300/50 hover:bg-white/[0.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
  >
    <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-blue-300" />
    <span>{children}</span>
  </a>
);

const ResumeCard = ({ children, className = "" }) => (
  <div
    className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-950/[0.03] dark:border-slate-800 dark:bg-slate-900/70 sm:p-6 ${className}`}
  >
    {children}
  </div>
);

export const Resume = () => (
  <main
    id="resume-print-area"
    className="min-h-screen bg-slate-50 py-8 text-slate-800 dark:bg-[#080d18] dark:text-slate-200 sm:py-12"
  >
    <Seo {...PAGE_SEO["/resume"]} path="/resume" />

    <Container>
      <header className="resume-section always-dark relative isolate overflow-hidden rounded-[1.75rem] bg-slate-950 px-6 py-8 text-white shadow-2xl shadow-blue-950/15 sm:px-10 sm:py-10 lg:px-12 lg:py-12">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-48 left-1/3 -z-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-200">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-emerald-400"
            />
            OPEN TO INTERNATIONAL REMOTE ROLES
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ backgroundColor: "#fff", color: "#0f172a" }}
            className="resume-screen-only inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <HiDownload aria-hidden="true" className="h-4 w-4" />
            Print / Save as PDF
          </button>
        </div>

        <div className="mt-9 max-w-3xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-blue-300">
            Curriculum vitae
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Abdullahi Oladipupo{" "}
            <span className="block text-blue-300">Musliudeen</span>
          </h1>
          <p className="mt-5 text-lg font-semibold leading-7 text-slate-100 sm:text-xl">
            Full-Stack Developer
            <span className="font-normal text-slate-400">
              {" "}
              · React, TypeScript, Python & Django
            </span>
          </p>
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-slate-300">
            <HiLocationMarker
              aria-hidden="true"
              className="h-4 w-4 text-blue-300"
            />
            Jos, Nigeria
          </p>
        </div>

        <div className="mt-7 flex flex-wrap gap-2.5">
          <ContactLink
            href="mailto:abdullahimusliudeen@gmail.com"
            icon={HiMail}
          >
            abdullahimusliudeen@gmail.com
          </ContactLink>
          <ContactLink href="tel:+2349026642320" icon={HiPhone}>
            +234 902 664 2320
          </ContactLink>
          <ContactLink
            href="https://www.linkedin.com/in/abdullahi-musliudeen-64435a239/"
            icon={HiExternalLink}
            external
          >
            LinkedIn
          </ContactLink>
          <ContactLink
            href="https://github.com/Muwatta"
            icon={HiExternalLink}
            external
          >
            GitHub
          </ContactLink>
          <ContactLink
            href="https://muwatta.com.ng"
            icon={HiExternalLink}
            external
          >
            Portfolio
          </ContactLink>
        </div>
      </header>

      <nav
        aria-label="Resume sections"
        className="resume-screen-only my-5 flex gap-2 overflow-x-auto pb-1 text-sm"
      >
        {[
          ["Projects", "projects"],
          ["Experience", "experience"],
          ["Skills", "skills"],
          ["Education", "education"],
        ].map(([label, id]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 transition hover:border-blue-300 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300"
          >
            {label}
          </a>
        ))}
        <a
          href="#resume-end"
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 font-semibold text-blue-700 dark:text-blue-300"
        >
          End of resume <HiArrowDown aria-hidden="true" className="h-4 w-4" />
        </a>
      </nav>

      <ResumeCard className="mt-5 border-l-4 border-l-blue-600 sm:p-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
          Profile
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-950 dark:text-white">
          Building useful products for real-world needs.
        </h2>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
          Full-Stack Developer with practical experience building responsive web
          applications, REST APIs, and data-driven platforms using React,
          TypeScript, Python, and Django. Experienced in turning organisational
          and educational challenges into software across EdTech, financial
          management, and AI-assisted agriculture. Combines software engineering
          with an educational background, clear communication, and a
          user-centred problem-solving approach. Interested in building
          scalable, accessible products with international teams.
        </p>
      </ResumeCard>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(18rem,0.85fr)]">
        <div className="min-w-0 space-y-9">
          <section id="projects" className="scroll-mt-24">
            <SectionHeading eyebrow="Selected work" title="Projects" id="projects-heading" />
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project, index) => (
                <article
                  key={project.name}
                  className="resume-project group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-950/[0.03] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/[0.06] dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-blue-900 sm:p-6"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tracking-widest text-blue-700 dark:text-blue-300">
                      0{index + 1}
                    </span>
                    <a
                      href={project.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${project.name} on GitHub`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-blue-950/50 dark:hover:text-blue-300"
                    >
                      GitHub
                      <HiExternalLink
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                      />
                    </a>
                  </div>
                  <h3 className="text-lg font-bold leading-snug text-slate-950 dark:text-white">
                    {project.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-blue-700 dark:text-blue-300">
                    {project.subtitle}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {project.technologies.map((technology) => (
                      <li key={technology}>
                        <SkillPill>{technology}</SkillPill>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <BulletList items={project.points} />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section id="experience" className="scroll-mt-24">
            <SectionHeading
              eyebrow="Teaching & leadership"
              title="Professional Experience"
              id="experience-heading"
            />
            <div className="space-y-4">
              {experience.map((role, index) => (
                <article
                  key={role.title}
                  className="resume-experience relative rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70 sm:p-6"
                >
                  <div className="flex gap-4">
                    <div className="flex shrink-0 flex-col items-center">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 font-mono text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        0{index + 1}
                      </span>
                      {index < experience.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="mt-2 h-full w-px bg-slate-200 dark:bg-slate-700"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pb-1">
                      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                        <h3 className="text-base font-bold text-slate-950 dark:text-white">
                          {role.title}
                        </h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {role.period}
                        </span>
                      </div>
                      <p className="mb-4 mt-1 text-sm font-semibold text-blue-700 dark:text-blue-300">
                        {role.organization}
                      </p>
                      <BulletList items={role.points} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section id="skills" className="scroll-mt-24">
            <ResumeCard>
              <SectionHeading
                eyebrow="What I work with"
                title="Skills"
                id="skills-heading"
              />
              <div className="space-y-5">
                {skillGroups.map((group) => (
                  <div key={group.name}>
                    <h3 className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
                      {group.name}
                    </h3>
                    <ul className="flex flex-wrap gap-1.5">
                      {group.items.map((skill) => (
                        <li key={skill}>
                          <SkillPill>{skill}</SkillPill>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </ResumeCard>
          </section>

          <section id="education" className="scroll-mt-24">
            <ResumeCard>
              <SectionHeading
                eyebrow="Academic background"
                title="Education"
                id="education-heading"
              />
              <div className="space-y-5">
                <article className="border-l-2 border-blue-500 pl-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    2019–2024
                  </p>
                  <h3 className="mt-1 font-bold leading-snug text-slate-950 dark:text-white">
                    Bachelor of Education (B.Ed.)
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Arabic Education
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Ahmadu Bello University, Zaria
                  </p>
                </article>
                <article className="border-l-2 border-cyan-500 pl-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Completed
                  </p>
                  <h3 className="mt-1 font-bold leading-snug text-slate-950 dark:text-white">
                    ALX Software Engineering Programme
                  </h3>
                </article>
              </div>
            </ResumeCard>
          </section>

          <ResumeCard>
            <SectionHeading eyebrow="Communication" title="Languages" />
            <dl className="space-y-3">
              {[
                ["English", "Professional communication"],
                ["Arabic", "Professional communication"],
              ].map(([language, level]) => (
                <div
                  key={language}
                  className="flex items-center justify-between gap-3"
                >
                  <dt className="font-semibold text-slate-900 dark:text-white">
                    {language}
                  </dt>
                  <dd className="text-right text-xs text-slate-500 dark:text-slate-400">
                    {level}
                  </dd>
                </div>
              ))}
            </dl>
          </ResumeCard>

          <ResumeCard>
            <SectionHeading eyebrow="A little more" title="Interests" />
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
              EdTech, AgriTech, SaaS products, and practical applications of AI.
              Based in Nigeria, comfortable collaborating with distributed
              teams.
            </p>
          </ResumeCard>
        </aside>
      </div>

      <footer
        id="resume-end"
        className="resume-screen-only mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70 sm:flex-row sm:items-center sm:p-8"
      >
        <div>
          <p className="text-lg font-bold text-slate-950 dark:text-white">
            Let’s build something useful.
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Open to remote opportunities and thoughtful collaborations.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex min-h-11 items-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Get in touch
        </Link>
      </footer>
    </Container>
  </main>
);

export default Resume;
