"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  claimAnonymousProgress,
  getSupabaseClient,
  sendMagicLink,
  signInWithEmailPassword,
  signInWithGoogle,
  signUpWithEmailPassword,
} from "@/lib/supabase";

type AuthMode = "signin" | "signup" | "magic";

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setCheckingSession(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user?.id) {
        await claimAnonymousProgress(session.user.id);
        router.replace("/");
        return;
      }
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user?.id) {
        await claimAnonymousProgress(session.user.id);
        router.replace("/");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleGoogleClick() {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok) {
        setErrorMsg(res.error || "Could not start Google sign-in.");
        setIsLoading(false);
      }
    } catch {
      setErrorMsg("Could not start Google sign-in.");
      setIsLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    if (mode !== "magic" && password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      if (mode === "magic") {
        const res = await sendMagicLink(trimmedEmail);
        if (!res.ok) {
          setErrorMsg(res.error || "Could not send magic link.");
        } else {
          setInfoMsg(`Magic sign-in link sent to ${trimmedEmail}. Check your inbox!`);
        }
      } else if (mode === "signup") {
        const res = await signUpWithEmailPassword(trimmedEmail, password);
        if (!res.ok) {
          setErrorMsg(res.error || "Could not create account.");
        } else if (res.needsConfirmation) {
          setInfoMsg(`Confirmation email sent to ${trimmedEmail}. Click the link to finish signing in!`);
        } else {
          router.replace("/");
        }
      } else {
        const res = await signInWithEmailPassword(trimmedEmail, password);
        if (!res.ok) {
          setErrorMsg(res.error || "Invalid email or password.");
        } else {
          router.replace("/");
        }
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top Bar */}
      <header className="border-b-[1.5px] border-cobalt bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 group focus:outline-none">
            <div className="leading-none">
              <div className="font-pixel font-bold text-3xl tracking-tighter text-cobalt transition-opacity group-hover:opacity-75">
                27
              </div>
              <div className="font-pixel font-bold text-xl tracking-tight text-cobalt -mt-1">
                NEWTON
              </div>
            </div>
            <span className="hidden sm:inline-block bg-ice text-cobalt border-[1.5px] border-cobalt rounded-full px-2 py-0.5 text-[10px] font-mono font-bold">
              SYNC
            </span>
          </Link>

          <Link
            href="/"
            className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3.5 py-2 hover:bg-ice"
          >
            ← BACK TO JOURNAL
          </Link>
        </div>
      </header>

      {/* Main Sign-In Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="pixel-box-lg bg-white w-full max-w-md p-6 sm:p-8">
          <div className="border-b border-cobalt pb-3 mb-5">
            <span className="bg-cobalt text-white font-mono text-[10px] font-bold rounded-full px-2.5 py-0.5">
              CROSS-DEVICE SYNC
            </span>
            <h1 className="font-display text-2xl sm:text-3xl text-cobalt mt-1.5">
              Sign in to 27 Newton
            </h1>
          </div>

          {checkingSession ? (
            <div className="py-10 text-center font-mono text-xs text-cobalt/75">
              Checking your session...
            </div>
          ) : (
            <>
              <p className="font-mono text-xs text-cobalt/80 mb-5 leading-relaxed">
                Keep your uploads, XP, streak, and badges synced across all your devices. Any guest
                logs you already made on this device will automatically carry over.
              </p>

              {/* Google Sign-In */}
              <button
                type="button"
                disabled={isLoading}
                onClick={handleGoogleClick}
                className="w-full pixel-btn bg-white text-cobalt font-mono text-xs sm:text-sm font-bold py-3 px-4 hover:bg-ice flex items-center justify-center gap-2.5 disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                CONTINUE WITH GOOGLE
              </button>

              <div className="flex items-center gap-3 my-5">
                <div className="h-[1px] flex-1 bg-cobalt/25" />
                <span className="font-mono text-[10px] font-bold text-cobalt/70">OR USE EMAIL</span>
                <div className="h-[1px] flex-1 bg-cobalt/25" />
              </div>

              {/* Mode Switcher */}
              <div className="grid grid-cols-3 gap-1.5 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`pixel-btn-sm py-1.5 font-mono text-[11px] font-bold ${
                    mode === "signin" ? "active-tab" : "bg-white text-cobalt hover:bg-ice"
                  }`}
                >
                  SIGN IN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`pixel-btn-sm py-1.5 font-mono text-[11px] font-bold ${
                    mode === "signup" ? "active-tab" : "bg-white text-cobalt hover:bg-ice"
                  }`}
                >
                  NEW ACCOUNT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("magic");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`pixel-btn-sm py-1.5 font-mono text-[11px] font-bold ${
                    mode === "magic" ? "active-tab" : "bg-white text-cobalt hover:bg-ice"
                  }`}
                >
                  EMAIL LINK
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block font-mono text-xs font-bold text-cobalt mb-1.5">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="explorer@example.com"
                    className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 font-mono text-xs bg-white focus:outline-none focus:bg-ice"
                  />
                </div>

                {mode !== "magic" && (
                  <div>
                    <label className="block font-mono text-xs font-bold text-cobalt mb-1.5">
                      PASSWORD
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 font-mono text-xs bg-white focus:outline-none focus:bg-ice"
                    />
                  </div>
                )}

                {errorMsg && (
                  <div className="border-[1.5px] border-cobalt bg-ice rounded-xl px-3 py-2 font-mono text-xs font-bold text-cobalt">
                    ⚠ {errorMsg}
                  </div>
                )}

                {infoMsg && (
                  <div className="border-[1.5px] border-cobalt bg-ice rounded-xl px-3 py-2 font-mono text-xs font-bold text-cobalt">
                    ✉ {infoMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full pixel-btn bg-cobalt text-white font-mono text-xs sm:text-sm font-bold py-3 hover:bg-white hover:text-cobalt disabled:opacity-60"
                >
                  {isLoading
                    ? "WORKING..."
                    : mode === "magic"
                    ? "★ SEND MAGIC SIGN-IN LINK"
                    : mode === "signup"
                    ? "★ CREATE ACCOUNT & SYNC"
                    : "★ SIGN IN & SYNC"}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-cobalt/20 text-center">
                <Link
                  href="/"
                  className="font-mono text-xs text-cobalt/75 hover:text-cobalt underline underline-offset-4"
                >
                  Continue as guest on this device instead
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
