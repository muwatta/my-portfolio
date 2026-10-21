# Muwatta — Portfolio and Algorise Tech Explorers Academy

This repository contains my personal portfolio and the **Algorise Tech Explorers
(ATE) Academy**, a learning platform built around the needs I see while teaching
programming and technology to young people.

The idea is to connect the work in one place: the portfolio presents my projects
and engineering practice, while the Academy turns real teaching and school
support needs into an online learning experience.

- **Portfolio:** [muwatta.com.ng](https://www.muwatta.com.ng/)
- **Academy:** [muwatta.com.ng/academy](https://www.muwatta.com.ng/academy)

## The Academy

The Academy supports programming and technology learning through courses,
lessons, practice, assignments, projects, assessments, and progress tracking.
Current learning paths include Python and C++.

It also provides separate workspaces for learners, teachers, graders, and
school administrators. A school administrator is assigned to a school and can
work with that school's learners without browsing other schools' student
records. The main administrator manages Academy-wide access and content.
Teachers can be assigned one school for student-signup review; only the
superadmin can grant or remove that assignment, and review actions are
restricted server-side to that school's pending requests. School administrators
can also review requests for their own school.

Privacy is enforced by the database as well as the interface: Supabase
PostgreSQL Row Level Security and server-side functions scope sensitive reads
and writes. Hiding a page or control in the browser is not treated as an
authorization boundary.

## Application architecture

This is one React application with two connected but distinct areas:

- **Portfolio:** public pages for projects, skills, writing, and contact.
- **Academy:** learning and administration features backed by Supabase.

The application uses Firebase for existing portfolio services and Supabase for
Academy authentication, PostgreSQL data, file storage, and selected realtime
features.

### Main technologies

- React 18, JavaScript, React Router, and Vite
- Tailwind CSS
- Firebase
- Supabase Auth, PostgreSQL, Row Level Security, Storage, and Edge Functions
- Vitest and Testing Library
- Vercel deployment configuration

## Run locally

### Requirements

- Node.js 18 or later
- npm
- Firebase and Supabase projects for the features that use those services

### Setup

```bash
git clone https://github.com/muwatta/my-portfolio.git
cd my-portfolio
npm install
```

Copy `.env.example` to `.env.local`, then fill in the values for the services
you want to run locally. The portfolio's Firebase configuration uses the
`VITE_FIREBASE_*` variables. Academy uses `VITE_SUPABASE_URL` and either
`VITE_SUPABASE_PUBLISHABLE_KEY` or the backward-compatible
`VITE_SUPABASE_ANON_KEY`. Production Academy authentication also requires a
Turnstile site key and matching Supabase CAPTCHA configuration.
Allow the deployed `/academy/courses` URL and its local development equivalent
in Supabase Auth's redirect URL allowlist; email confirmation sends new learners
to the signed-in course library. Hosted Supabase confirmation email templates
are configured separately from `supabase/templates/confirmation.html`, so update
the hosted template when its wording needs to match.

```bash
npm run dev
```

Vite serves the application at `http://localhost:5173`.

### Useful commands

```bash
npm run lint
npm test -- --run
npm run build
npm run preview
```

`npm run build` generates the blog data and sitemap before building and
prerendering the site.

## Database changes

Academy schema changes are recorded in `supabase/migrations/`. Apply migrations
to the intended Supabase project using the team's normal migration workflow;
review the target and migration history before applying production changes.
Do not reset a production database to apply an update.

The frontend requires browser-safe Firebase and Supabase configuration.
**Never place service-role keys, CAPTCHA secrets, or AI provider credentials in
`VITE_` variables or commit them to the repository.** Configure server-side
credentials through the relevant provider's secrets/settings.

## Repository map

```text
public/                 Static assets and public CMS files
src/                    React application, pages, components, and services
content/blog/            Blog source content
scripts/                 Build, migration, and maintenance scripts
supabase/migrations/     Academy database migrations
supabase/functions/      Academy server-side functions
executor/                Code-grading executor prototype
```

## Deployment

The site is configured for Vercel. Set the required environment variables in
the deployment environment, deploy the frontend, and apply Supabase migrations
and functions through their respective workflows. Frontend deployment alone
does not deploy database changes or server-side functions.

## About

I am Abdullahi Musliudeen, a software developer and the founder of Algorise Tech
Explorers. I work across software engineering and technology education, with an
interest in backend systems, learning platforms, AI, and embedded projects.

- [Portfolio](https://www.muwatta.com.ng/)
- [GitHub](https://github.com/Muwatta)
- [LinkedIn](https://www.linkedin.com/in/muwatta)
- [X](https://x.com/MusliudeenAbdu1)
