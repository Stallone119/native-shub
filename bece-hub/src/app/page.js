"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ClipboardList, BookOpen, Users, ArrowRight, GraduationCap } from "lucide-react";

function useInView() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, inView];
}

function FadeIn({ children, delay = 0, className = "" }) {
  const [ref, inView] = useInView();

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

const FEATURES = [
  {
    icon: ClipboardList,
    title: "Track Your Progress",
    body: "Log what you studied every day and watch your streaks, scores, and time-on-task build up over the term.",
  },
  {
    icon: BookOpen,
    title: "Get Assignments",
    body: "Your coach assigns targeted tasks and resources based on exactly where you're struggling.",
  },
  {
    icon: Users,
    title: "Parent Monitoring",
    body: "Parents follow their child's daily progress and coach feedback without lifting a pen.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <KenteStrip />

      <header className="max-w-6xl mx-auto w-full px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <GraduationCap size={22} className="text-accent" strokeWidth={2.2} />
          </div>
          <span className="font-bold text-lg text-gray-900 tracking-tight">BECE Progress Hub</span>
        </div>
        <Link
          href="/login"
          className="text-sm font-semibold text-primary hover:underline hidden sm:block"
        >
          Log In
        </Link>
      </header>

      <main className="flex-1">
        <section className="max-w-4xl mx-auto px-6 pt-10 pb-20 text-center">
          <FadeIn>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.1] text-gray-900">
              BECE Progress Hub
            </h1>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="mt-4 text-lg sm:text-xl font-semibold text-primary">
              Your Personal BECE Coaching Platform
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <p className="mt-5 text-base sm:text-lg text-gray-600 leading-relaxed max-w-2xl mx-auto">
              Daily practice logs, personal coaching, and progress that students, coaches, and
              parents can all see clearly — built for students preparing for the BECE, one topic
              at a time.
            </p>
          </FadeIn>
          <FadeIn delay={300}>
            <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center items-center">
              <Link
                href="/request-access"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3.5 font-semibold text-white transition-transform active:scale-[0.98] hover:brightness-110 w-full sm:w-auto"
              >
                Request Access <ArrowRight size={18} />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary px-8 py-3.5 font-semibold text-primary transition-transform active:scale-[0.98] hover:bg-primary/5 w-full sm:w-auto"
              >
                Log In
              </Link>
            </div>
          </FadeIn>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-24">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <FadeIn key={f.title} delay={i * 120}>
                <div className="h-full rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-6 text-left">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <f.icon size={22} className="text-primary" />
                  </div>
                  <h3 className="mt-4 font-bold text-lg text-gray-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-gray-600 leading-relaxed">{f.body}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#eee4c0] bg-white">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-gray-500">
          <span>&copy; {new Date().getFullYear()} BECE Progress Hub. All rights reserved.</span>
          <span>Made for students across Ghana 🇬🇭</span>
        </div>
      </footer>
    </div>
  );
}

function KenteStrip() {
  return (
    <div className="w-full h-2.5 overflow-hidden">
      <svg width="100%" height="10" viewBox="0 0 120 10" preserveAspectRatio="none">
        <defs>
          <pattern id="kente" width="12" height="10" patternUnits="userSpaceOnUse">
            <rect width="12" height="10" fill="#006633" />
            <polygon points="0,10 6,0 12,10" fill="#F9A825" />
            <rect x="5.2" y="0" width="1.6" height="10" fill="#CE1126" />
          </pattern>
        </defs>
        <rect width="120" height="10" fill="url(#kente)" />
      </svg>
    </div>
  );
}