"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft, Eye, EyeOff, Mail } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase";

const ROLE_HOME = {
  admin: "/admin",
  coach: "/coach/dashboard",
  student: "/student/dashboard",
  parent: "/parent/dashboard",
};

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loggingIn, setLoggingIn] = useState(false);
  const [sendingMagicLink, setSendingMagicLink] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  function validateEmail() {
    if (!email.trim()) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
    return null;
  }

  async function handlePasswordLogin(e) {
    e.preventDefault();
    const e1 = validateEmail();
    const e2 = !password ? "Enter your password." : null;
    if (e1 || e2) {
      setErrors({ email: e1, password: e2 });
      return;
    }
    setErrors({});
    setLoggingIn(true);

    try {
      const result = await login(email.trim(), password);

      if (!result.success) {
        if (result.error?.toLowerCase().includes("pending approval")) {
          toast.error(result.error, { duration: 6000 });
        } else if (result.error?.toLowerCase().includes("invalid login credentials")) {
          toast.error("Incorrect email or password.");
        } else {
          toast.error(result.error || "Unable to log in. Please try again.");
        }
        return;
      }

      const role = result.profile?.role;
      const destination = ROLE_HOME[role] || "/";
      toast.success("Welcome back!");
      router.push(destination);
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleMagicLink() {
    const e1 = validateEmail();
    if (e1) {
      setErrors({ email: e1 });
      return;
    }
    setErrors({});
    setSendingMagicLink(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw new Error(error.message);

      setMagicLinkSent(true);
      toast.success("Magic link sent! Check your email.");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Couldn't send magic link. Please try again.");
    } finally {
      setSendingMagicLink(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-10">
      <div className="max-w-md w-full">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary mb-6">
          <ArrowLeft size={16} /> Back
        </Link>

        <div className="rounded-2xl bg-white shadow-[0_4px_20px_rgba(13,40,24,0.06)] p-7 sm:p-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
          <p className="text-sm text-gray-600 mt-1 mb-6">Log in to your BECE Progress Hub account.</p>

          {magicLinkSent ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <Mail size={26} className="text-primary" />
              </div>
              <p className="mt-4 text-gray-700 leading-relaxed">
                We've sent a magic link to <b>{email}</b>. Open it on this device to log in.
              </p>
              <button
                onClick={() => setMagicLinkSent(false)}
                className="mt-5 text-sm font-semibold text-primary underline"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handlePasswordLogin} noValidate>
              <label className="block mb-4">
                <span className="block text-sm font-semibold mb-1.5 text-gray-900">Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  className={`w-full rounded-xl border-2 ${
                    errors.email ? "border-red-400" : "border-[#e6ddc0]"
                  } focus:border-primary outline-none px-4 py-2.5 bg-[#FFFDF6] text-gray-900 placeholder:text-gray-400`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && <span className="block text-xs font-medium text-red-600 mt-1">{errors.email}</span>}
              </label>

              <label className="block mb-2">
                <span className="block text-sm font-semibold mb-1.5 text-gray-900">Password</span>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className={`w-full rounded-xl border-2 ${
                      errors.password ? "border-red-400" : "border-[#e6ddc0]"
                    } focus:border-primary outline-none px-4 py-2.5 pr-11 bg-[#FFFDF6] text-gray-900 placeholder:text-gray-400`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <span className="block text-xs font-medium text-red-600 mt-1">{errors.password}</span>}
              </label>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
              >
                {loggingIn ? <Spinner /> : "Log In"}
              </button>

              <div className="flex items-center gap-3 my-5">
                <div className="h-px flex-1 bg-[#eee4c0]" />
                <span className="text-xs font-semibold text-gray-400">OR</span>
                <div className="h-px flex-1 bg-[#eee4c0]" />
              </div>

              <button
                type="button"
                onClick={handleMagicLink}
                disabled={sendingMagicLink}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary px-5 py-3 font-semibold text-primary transition-transform active:scale-[0.98] disabled:opacity-60"
              >
                {sendingMagicLink ? <Spinner dark /> : (
                  <>
                    <Mail size={16} /> Send Magic Link
                  </>
                )}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-gray-600 mt-7">
            New here?{" "}
            <Link href="/request-access" className="font-semibold text-primary underline">
              Request access
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Spinner({ dark }) {
  return (
    <span
      className={`w-4 h-4 rounded-full border-2 animate-spin ${
        dark ? "border-primary/30 border-t-primary" : "border-white/40 border-t-white"
      }`}
    />
  );
}