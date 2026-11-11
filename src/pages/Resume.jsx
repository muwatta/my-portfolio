import { Link } from "react-router-dom";
import { HiDownload } from "react-icons/hi";
import { Container } from "../components/layout/Container";
import Seo from "../components/seo/Seo";
import { PAGE_SEO } from "../data/pageSeo";

const skills = [
  {
    name: "Frontend",
    items:
      "React · JavaScript · TypeScript · Next.js · HTML5 · CSS3 · Tailwind CSS · Vite",
  },
  {
    name: "Backend",
    items: "Python · Django · Django REST Framework · REST API development",
  },
  { name: "Databases", items: "PostgreSQL · MySQL · Redis" },
  {
    name: "Tools & infrastructure",
    items: "Git · GitHub · Docker · Linux · Vercel · Celery",
  },
  {
    name: "Engineering practices",
    items:
      "Component-based architecture · Responsive design · Authentication · Role-based access control · API integration · Testing",
  },
  {
    name: "Additional technologies",
    items: "Arduino · AI integration",
  },
];

const projects = [
  {
    name: "Madrasah LMS",
    subtitle: "Full-Stack Educational Platform",
    href: "https://github.com/Muwatta/madrasah-lms",
    technologies:
      "Django · Django REST Framework · React · TypeScript · PostgreSQL · Redis · Celery · Docker",
    points: [
      "Built a learning management platform for Islamic educational institutions, with role-based portals for administrators, teachers, students, parents, and board members.",
      "Developed assessment, automated grading, reporting, and student performance features.",
      "Integrated REST APIs and JWT authentication, with multilingual Arabic and English interfaces and RTL support.",
      "Documented backend test coverage for core application modules.",
    ],
  },
  {
    name: "Solace Staff Cooperative Management System",
    subtitle: "Financial and Administrative Platform",
    href: "https://github.com/Muwatta/ssc-cooperative-system",
    technologies:
      "React · TypeScript · Django REST Framework · PostgreSQL",
    points: [
      "Digitised cooperative financial and administrative operations, including member management, savings, and loan processing.",
      "Implemented multi-stage approval workflows, financial reporting, audit trails, and role-based access controls.",
      "Designed workflows to support accountability and financial transparency.",
    ],
  },
  {
    name: "AgroGuard",
    subtitle: "AI Smart Farming System",
    href: "https://github.com/Muwatta/agroguard",
    technologies: "Python · Flask · AI · Arduino · JavaScript",
    points: [
      "Developed an agricultural technology prototype combining computer vision and hardware automation.",
      "Implemented pest detection and a web-based monitoring dashboard.",
      "Integrated Arduino soil-moisture monitoring and automatic irrigation, exploring practical AI and IoT applications.",
    ],
  },
  {
    name: "Conference Ticket Generator",
    subtitle: "Multi-step Ticket Application",
    href: "https://github.com/Muwatta/ticket-generator",
    technologies: "React · Vite · Tailwind CSS · Cloudinary",
    points: [
      "Built attendee information capture, image uploads, and ticket previews.",
      "Created reusable components and responsive user interfaces.",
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
      "Organised and facilitated practical technology bootcamps for secondary school students.",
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
      "Built strong communication, presentation, and problem-solving skills.",
    ],
  },
];

const Section = ({ title, children }) => (
  <section className="resume-section">
    <h2 className="mb-4 border-b border-slate-200 pb-2 text-xl font-bold text-slate-900 dark:border-slate-700 dark:text-white">
      {title}
    </h2>
    {children}
  </section>
);

const BulletList = ({ items }) => (
  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

export const Resume = () => (
  <main
    id="resume-print-area"
    className="min-h-screen bg-white py-10 text-slate-800 dark:bg-[#06090f] dark:text-slate-200 sm:py-14"
  >
    <Seo {...PAGE_SEO["/resume"]} path="/resume" />

    <Container className="max-w-4xl">
      <header className="resume-section mb-8 border-b border-slate-200 pb-7 text-center dark:border-slate-700 sm:mb-10">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
          Curriculum Vitae
        </p>
        <h1 className="text-3xl font-extrabold leading-tight text-slate-950 dark:text-white sm:text-4xl">
          Abdullahi Oladipupo Musliudeen
        </h1>
        <p className="mt-2 text-lg font-semibold text-blue-700 dark:text-blue-300">
          Full-Stack Developer | React, TypeScript, Python & Django
        </p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Jos, Nigeria · Open to International Remote Opportunities
        </p>
        <address className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm not-italic">
          <a
            href="mailto:abdullahimusliudeen@gmail.com"
            className="text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
          >
            abdullahimusliudeen@gmail.com
          </a>
          <a
            href="tel:+2349026642320"
            className="text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
          >
            +234 902 664 2320
          </a>
          <a
            href="https://www.linkedin.com/in/abdullahi-musliudeen-64435a239/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
          >
            LinkedIn
          </a>
          <a
            href="https://github.com/Muwatta"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
          >
            GitHub
          </a>
          <a
            href="https://muwatta.com.ng"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
          >
            Portfolio
          </a>
        </address>
      </header>

      <div className="resume-screen-only mb-8 flex justify-center">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-blue-800"
        >
          <HiDownload aria-hidden="true" className="h-5 w-5" />
          Print / Save as PDF
        </button>
      </div>

      <div className="space-y-8 sm:space-y-9">
        <Section title="Professional Summary">
          <p className="text-sm leading-7 text-slate-700 dark:text-slate-300">
            Full-Stack Developer with practical experience building responsive
            web applications, REST APIs, and data-driven platforms using React,
            TypeScript, Python, and Django. Experienced in translating
            organisational and educational challenges into software solutions
            across educational technology, financial management, and
            AI-assisted agriculture. Combines software engineering experience
            with an educational background, clear communication, and a
            user-centred problem-solving approach. Interested in building
            scalable, accessible applications with international teams.
          </p>
        </Section>

        <Section title="Technical Skills">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {skills.map((skill) => (
              <div key={skill.name}>
                <dt className="font-bold text-slate-900 dark:text-white">
                  {skill.name}
                </dt>
                <dd className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {skill.items}
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Selected Software Projects">
          <div className="space-y-6">
            {projects.map((project) => (
              <article key={project.name} className="resume-project">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {project.name}
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      {" "}
                      — {project.subtitle}
                    </span>
                  </h3>
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
                  >
                    GitHub
                  </a>
                </div>
                <p className="mt-1 text-xs font-semibold leading-5 text-slate-600 dark:text-slate-400">
                  Technologies: {project.technologies}
                </p>
                <div className="mt-2">
                  <BulletList items={project.points} />
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section title="Professional Experience">
          <div className="space-y-6">
            {experience.map((role) => (
              <article key={role.title} className="resume-experience">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {role.title}
                  </h3>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {role.period}
                  </span>
                </div>
                <p className="mb-2 text-sm font-semibold text-blue-700 dark:text-blue-300">
                  {role.organization}
                </p>
                <BulletList items={role.points} />
              </article>
            ))}
          </div>
        </Section>

        <Section title="Education">
          <div className="space-y-4">
            <article>
              <div className="flex flex-wrap justify-between gap-x-4">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Bachelor of Education (B.Ed.), Arabic Education
                </h3>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  2019–2024
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Ahmadu Bello University, Zaria
              </p>
            </article>
            <article>
              <h3 className="font-bold text-slate-900 dark:text-white">
                ALX Software Engineering Programme
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Completed
              </p>
            </article>
          </div>
        </Section>

        <Section title="Languages">
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">English</strong>{" "}
              — Professional communication
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Arabic</strong>{" "}
              — Professional communication
            </li>
          </ul>
        </Section>

        <Section title="Additional Information">
          <BulletList
            items={[
              "Based in Nigeria and interested in fully remote international opportunities.",
              "Comfortable working with distributed development tools and collaborative workflows.",
              "Interested in EdTech, AgriTech, SaaS products, and practical applications of AI.",
            ]}
          />
        </Section>
      </div>

      <footer className="resume-screen-only mt-12 border-t border-slate-200 pt-8 text-center dark:border-slate-700">
        <p className="mb-5 text-slate-700 dark:text-slate-300">
          Want to build something great together?
        </p>
        <Link
          to="/contact"
          className="inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-800"
        >
          Get in Touch
        </Link>
      </footer>
    </Container>
  </main>
);

export default Resume;
