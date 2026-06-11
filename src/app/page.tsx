import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-surface-base)] relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[oklch(0.55_0.18_270_/_0.08)] rounded-full blur-[120px] animate-pulse-glow" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[oklch(0.72_0.17_165_/_0.05)] rounded-full blur-[100px] animate-pulse-glow delay-500" />
      </div>

      {/* Grid pattern overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 md:px-12 lg:px-20">
        <Link href="/" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Folioreport" className="h-11 w-auto" />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="h-10 px-5 rounded-xl text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-raised)] transition-all flex items-center"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="h-10 px-5 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white text-sm font-semibold shadow-lg shadow-[var(--color-primary)]/25 hover:shadow-[var(--color-primary)]/40 hover:brightness-110 active:scale-[0.98] transition-all flex items-center"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center pb-20">
        {/* Badge */}
        <div className="animate-fade-in mb-6">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium bg-[var(--color-primary)]/10 text-[var(--color-primary-light)] border border-[var(--color-primary)]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-pulse" />
            Now in public beta
          </span>
        </div>

        {/* Headline */}
        <h1 className="animate-fade-in-up max-w-3xl text-4xl sm:text-5xl md:text-6xl font-extrabold leading-[1.1] tracking-tight mb-6">
          <span className="text-[var(--color-text-primary)]">
            Send your clients a{" "}
          </span>
          <span className="bg-linear-to-r from-[var(--color-primary-light)] via-[var(--color-accent)] to-[var(--color-primary-light)] bg-clip-text text-transparent">
            monthly report
          </span>
          <span className="text-[var(--color-text-primary)]">
            {" "}in zero minutes.
          </span>
        </h1>

        {/* Subheadline */}
        <p className="animate-fade-in-up delay-100 max-w-xl text-lg text-[var(--color-text-secondary)] leading-relaxed mb-10">
          Automated PageSpeed scores, Google Analytics insights, and uptime
          monitoring — beautifully packaged and delivered to your clients every
          month.
        </p>

        {/* CTAs */}
        <div className="animate-fade-in-up delay-200 flex flex-col sm:flex-row gap-4 mb-16">
          <Link
            href="/register"
            className="group h-12 px-8 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-xl shadow-[var(--color-primary)]/30 hover:shadow-[var(--color-primary)]/50 hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            Start free trial
            <svg
              className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </Link>
          <a
            href="#features"
            className="h-12 px-8 rounded-xl border border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-text-muted)] font-medium text-sm transition-all flex items-center justify-center"
          >
            See how it works
          </a>
        </div>

        {/* Social Proof */}
        <div className="animate-fade-in-up delay-300 flex items-center gap-3 text-sm text-[var(--color-text-muted)]">
          <div className="flex -space-x-2">
            {["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd"].map(
              (color, i) => (
                <div
                  key={i}
                  className="w-7 h-7 rounded-full border-2 border-[var(--color-surface-base)] flex items-center justify-center text-[10px] font-bold text-white"
                  style={{ backgroundColor: color }}
                >
                  {["JD", "AS", "MK", "RL"][i]}
                </div>
              )
            )}
          </div>
          <span>
            Trusted by <strong className="text-[var(--color-text-secondary)]">250+</strong> freelancers
          </span>
        </div>

        {/* Feature Cards */}
        <div
          id="features"
          className="animate-fade-in-up delay-400 mt-24 grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl w-full"
        >
          {[
            {
              icon: (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              ),
              title: "PageSpeed Scores",
              desc: "Performance, Accessibility, SEO & Best Practices — all automated.",
            },
            {
              icon: (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              ),
              title: "Analytics Insights",
              desc: "Sessions, users, bounce rate, and top pages from Google Analytics.",
            },
            {
              icon: (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              ),
              title: "Auto Email Delivery",
              desc: "PDF reports sent to your clients on the same day every month.",
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="group p-6 rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-black/20"
            >
              <div className="w-11 h-11 rounded-xl bg-linear-to-br from-[var(--color-primary)]/15 to-[var(--color-accent)]/15 flex items-center justify-center text-[var(--color-primary)] mb-4 group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>
              <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-1.5">
                {feature.title}
              </h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[var(--color-border)] py-6 px-6 md:px-12 lg:px-20 flex items-center justify-between text-xs text-[var(--color-text-muted)]">
        <span>&copy; {new Date().getFullYear()} Folioreport. All rights reserved.</span>
        <span className="flex items-center gap-1">
          Built for freelancers
          <span className="text-red-400">♥</span>
        </span>
      </footer>
    </div>
  );
}
