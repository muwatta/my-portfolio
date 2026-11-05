import AnimatedBackground from "../components/layout/AnimatedBackground";
import Seo from "../components/seo/Seo";
import { homeSchema } from "../lib/seo";
import {
  Hero,
  ValueProposition,
  Skills,
  FeaturedProjects,
  TeachingImpact,
  CoursePreview,
  ImpactMetrics,
  AboutSummary,
  CallToAction,
} from "../features/home";

export default function Home() {
  return (
    <>
      <Seo
        title="Abdullahi Musliudeen | Algorise Tech Explorers"
        description="Founder of Algorise Tech Explorers, building practical software, mentoring learners, and teaching Python, AI/ML, C++, and real-world product skills."
        path="/"
        jsonLd={homeSchema}
      />

      <div className="home-page relative min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-blue-500/30 transition-colors duration-300">
        <AnimatedBackground />
        <main className="relative z-10">
          <Hero />
          <ValueProposition />
          <Skills />
          <FeaturedProjects />
          <TeachingImpact />
          <CoursePreview />
          <ImpactMetrics />
          <AboutSummary />
          <CallToAction />
        </main>
      </div>
    </>
  );
}
