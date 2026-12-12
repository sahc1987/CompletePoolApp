"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass } from "@/components/styles";
import { getDemoLogin, getLoginFeedback } from "./actions";

// Selling points on the hero panel, each with its own glyph so the list reads
// as three distinct capabilities rather than three identical ticks.
const HIGHLIGHTS = [
  {
    title: "Shared crew calendar",
    body: "Assign and reschedule jobs without a phone call.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="3" />
        <path d="M8 2v4M16 2v4M3 10h18" />
      </>
    ),
  },
  {
    title: "Live materials & stock",
    body: "Know what is on the truck before you drive out.",
    icon: (
      <>
        <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" />
        <path d="M3 7.5 12 12l9-4.5M12 12v9" />
      </>
    ),
  },
  {
    title: "Estimates signed on-site",
    body: "Build it, price it, and collect a signature at the pool.",
    icon: (
      <>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5M9 15l2 2 4-4" />
      </>
    ),
  },
];

function Icon({
  children,
  className,
}: Readonly<{
  children: React.ReactNode;
  className?: string;
}>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

/**
 * Where to land after signing in. Both the middleware and the session renewer
 * append the page the user was on when their session lapsed, so they resume
 * where they left off instead of always at the calendar.
 *
 * Only a path on this site is accepted: a caller can put anything in the query
 * string, and "//evil.example" or "https://evil.example" would otherwise turn
 * the login page into an open redirect that carries the user off-site right
 * after they've typed their password.
 */
function safeCallbackUrl(): string {
  const raw = new URLSearchParams(window.location.search).get("callbackUrl");
  if (!raw) return "/calendar";
  let path = raw;
  // Middleware writes an absolute URL; accept it only if it's our own origin.
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (url.origin !== window.location.origin) return "/calendar";
      path = url.pathname + url.search;
    } catch {
      return "/calendar";
    }
  }
  if (!path.startsWith("/") || path.startsWith("//")) return "/calendar";
  // Bouncing back to /login would strand them on the form they just cleared.
  if (path === "/login" || path.startsWith("/login?")) return "/calendar";
  return path;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Seconds left on a lockout. The server is the real gate; this only keeps the
  // form from inviting attempts that are guaranteed to fail.
  const [lockedFor, setLockedFor] = useState(0);

  // Tick the lockout down to zero.
  useEffect(() => {
    if (lockedFor <= 0) return;
    const t = setTimeout(() => {
      setLockedFor((s) => s - 1);
      // Drop the lockout message as the window closes, so it isn't left on
      // screen claiming a wait that has already elapsed.
      if (lockedFor === 1) setError(null);
    }, 1000);
    return () => clearTimeout(t);
  }, [lockedFor]);

  const locked = lockedFor > 0;

  // The public read-only demo account, when it's switched on. Asked for once
  // rather than built in, so turning the demo off needs no redeploy of this page.
  const [demo, setDemo] = useState<{ email: string; password: string } | null>(null);
  useEffect(() => {
    getDemoLogin()
      .then(setDemo)
      .catch(() => setDemo(null));
  }, []);

  async function enterDemo() {
    if (!demo || loading) return;
    setError(null);
    setLoading(true);
    const result = await signIn("credentials", {
      email: demo.email,
      password: demo.password,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError("The demo isn't available right now. Try again in a minute.");
      return;
    }
    router.push("/calendar");
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (locked || loading) return;
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      // NextAuth collapses every failure into one opaque error, so ask the
      // server whether this was a bad password or an active lockout.
      const fb = await getLoginFeedback(email);
      setLoading(false);

      if (fb.lockedSeconds > 0) {
        setLockedFor(fb.lockedSeconds);
        setPassword("");
        setError(
          `Too many failed attempts. Try again in ${fb.lockedSeconds} seconds.`
        );
      } else if (fb.attemptsLeft > 0) {
        setError(
          `Email or password is wrong. ${fb.attemptsLeft} ${
            fb.attemptsLeft === 1 ? "attempt" : "attempts"
          } left before your account is locked for 30 seconds.`
        );
      } else {
        setError("Email or password is wrong.");
      }
      return;
    }

    setLoading(false);
    router.push(safeCallbackUrl());
    router.refresh();
  }

  // Caps Lock silently breaks a password entry more often than anything else,
  // so warn while the field has focus instead of spending an attempt on it.
  function trackCaps(e: React.KeyboardEvent<HTMLInputElement>) {
    setCapsOn(e.getModifierState?.("CapsLock") ?? false);
  }

  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel: the same solid navy as the app bar, so signing in and
          the app read as one product. The teal rule at the bottom echoes the
          active-page marker in the nav. */}
      <section className="relative hidden border-b-4 border-teal-500 bg-navy-900 lg:flex lg:flex-col lg:justify-between lg:p-14 xl:p-16">
        <img
          src="/logo-header.svg"
          alt="Complete Pool Service Inc."
          className="h-10 w-auto self-start brightness-0 invert"
        />

        <div className="max-w-lg">
          <h1 className="text-[2.75rem] font-bold leading-[1.08] tracking-tight text-white xl:text-5xl">
            Run every job,
            <br />
            start to signed.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-chrome-100/85">
            Scheduling, worker assignments, materials, and estimates — the whole
            operation for Complete Pool Service Inc., in one place.
          </p>

          <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="flex items-start gap-3.5 py-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-300">{h.icon}</Icon>
                <span>
                  <span className="block text-[15px] font-semibold text-white">
                    {h.title}
                  </span>
                  <span className="mt-0.5 block text-sm text-chrome-100/85">
                    {h.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-chrome-100/80">
          © {new Date().getFullYear()} Complete Pool Service Inc.
        </p>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[26rem]">
          <img
            src="/logo-full.svg"
            alt="Complete Pool Service Inc."
            className="mx-auto mb-8 w-48 lg:hidden"
          />

          <div className="rounded-lg border border-line bg-white p-7 shadow-card sm:p-9">
            <div className="mb-7">
              <h2 className="text-2xl font-bold tracking-tight text-navy-900">
                Sign in
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Use the email and password your administrator gave you.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate={false}>
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
                <div className="relative">
                  <Icon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-faint">
                    <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
                    <path d="m3.5 7 8.5 6 8.5-6" />
                  </Icon>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@completepool.com"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClass} pl-12`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <Icon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-faint">
                    <rect x="4" y="10.5" width="16" height="10.5" rx="2.5" />
                    <path d="M8 10.5V7a4 4 0 1 1 8 0v3.5" />
                  </Icon>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={trackCaps}
                    onKeyDown={trackCaps}
                    onBlur={() => setCapsOn(false)}
                    className={`${inputClass} pl-12 pr-14`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-faint transition hover:bg-chrome-100 hover:text-navy-700"
                  >
                    <Icon className="h-5 w-5">
                      {showPassword ? (
                        <>
                          <path d="M3 3l18 18" />
                          <path d="M10.6 10.7a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.4 5.3A9.5 9.5 0 0 1 12 5c5 0 9 4.5 9 7a12 12 0 0 1-2.4 3.4M6.2 6.7C4.1 8.1 3 10.2 3 12c0 2.5 4 7 9 7 1.4 0 2.7-.3 3.9-.9" />
                        </>
                      ) : (
                        <>
                          <path d="M3 12s3.6-7 9-7 9 7 9 7-3.6 7-9 7-9-7-9-7z" />
                          <circle cx="12" cy="12" r="2.75" />
                        </>
                      )}
                    </Icon>
                  </button>
                </div>
                {capsOn && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-warn">
                    <Icon className="h-3.5 w-3.5">
                      <path d="M12 4 4 13h4v7h8v-7h4z" />
                    </Icon>
                    Caps Lock is on
                  </p>
                )}
              </div>

              {/* While locked, the live countdown replaces the stored message so
                  the number on screen stays truthful. */}
              {(locked || error) && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/[0.07] px-3.5 py-3 text-sm text-danger"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7.5v5M12 16h.01" />
                  </Icon>
                  <span>
                    {locked
                      ? `Too many failed attempts. Try again in ${lockedFor} second${
                          lockedFor === 1 ? "" : "s"
                        }.`
                      : error}
                  </span>
                </p>
              )}

              <button
                type="submit"
                disabled={loading || locked}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-3.5 font-semibold text-white transition hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      opacity="0.3"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {locked
                  ? `Locked — ${lockedFor}s`
                  : loading
                    ? "Signing in…"
                    : "Sign in"}
              </button>
            </form>

            {demo && (
              <div className="mt-6 border-t border-line/70 pt-6">
                <button
                  type="button"
                  onClick={enterDemo}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-field/60 bg-white py-3 font-semibold text-navy-900 transition hover:border-field hover:bg-chrome-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Icon className="h-5 w-5">
                    <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                    <circle cx="12" cy="12" r="2.75" />
                  </Icon>
                  Explore the demo
                </button>
                <p className="mt-3 text-center text-xs text-muted">
                  Read-only sample account, with nothing saved. Or sign in with{" "}
                  <span className="font-semibold text-ink">{demo.email}</span> /{" "}
                  <span className="font-semibold text-ink">{demo.password}</span>
                </p>
              </div>
            )}
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-faint">
            <Icon className="h-3.5 w-3.5">
              <rect x="4" y="10.5" width="16" height="10.5" rx="2.5" />
              <path d="M8 10.5V7a4 4 0 1 1 8 0v3.5" />
            </Icon>
            Secure sign-in · Contact an administrator for access
          </p>
        </div>
      </section>
    </main>
  );
}
