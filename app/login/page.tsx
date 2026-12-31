'use client';

import React, { useState, useEffect, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authService } from '../../services/authService';
import { discardStalePushToken } from '../../lib/fcm';
import { extractApiError } from '../../lib/apiHelpers';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const LanguageSelector = dynamic(() => import('../components/LanguageSelector'), {
  ssr: false,
});
import {
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  Lock,
} from 'lucide-react';

const RESEND_AFTER_SECONDS = 30;
// Set to false to re-enable the 2-step SMTP/OTP login flow later.
const USE_DIRECT_LOGIN = true;

const extractErrorMessage = (err: unknown) =>
  extractApiError(err, { fallback: 'Server request failed', includeLoc: false, arraySep: ' | ' });

export default function LoginPage() {
  const router = useRouter();
  const { accent, resolvedMode } = useTheme();
  const { t } = useLanguage();

  // 🟢 Safe Translation Helper
  const getT = (key: string, fallback: string) => {
    const val = t(key);
    return val && val !== key ? val : fallback;
  };

  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');

  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_AFTER_SECONDS);
  const [apiMessage, setApiMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const emailValid = /^\S+@\S+\.\S+$/.test(email.trim());
  const formValid = emailValid && password.trim().length > 0;
  const isDark = resolvedMode === 'dark';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token')?.trim();
      if (!token) void discardStalePushToken();
      if (token) {
        router.replace('/dashboard');
      }
    }
  }, [router]);

  useEffect(() => {
    if (step !== 'code' || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [step, countdown]);

  const handleSendCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!formValid || isSendingOtp) return;

    setIsSendingOtp(true);
    setApiMessage(null);

    try {
      if (USE_DIRECT_LOGIN) {
        const res = await authService.directLogin(email.trim(), password.trim());

        localStorage.setItem('access_token', res.access_token);
        localStorage.setItem('token_type', res.token_type);
        localStorage.setItem('user_role', res.role);
        localStorage.setItem('kognos_role', JSON.stringify({ id: res.role, label: res.role_display || res.role }));
        localStorage.setItem('kognos_user', res.user?.full_name || res.profile?.name || email.trim());
        localStorage.setItem('user_email', res.user?.email || email.trim());
        if (res.user?.mobile) localStorage.setItem('user_mobile', res.user.mobile);

        if (res.profile) {
          localStorage.setItem('user_profile', JSON.stringify(res.profile));
        } else if (res.user) {
          localStorage.setItem('user_profile', JSON.stringify(res.user));
        } else {
          localStorage.removeItem('user_profile');
        }

        router.push('/dashboard');
        return;
      }

      const result = await authService.loginWithEmail(email.trim(), password.trim());
      setStep('code');
      setCode('');
      setCountdown(RESEND_AFTER_SECONDS);

      setApiMessage({
        type: 'success',
        text: result.detail || `A 6-digit verification code has been sent to ${result.email || email.trim()}`,
      });
    } catch (err) {
      setApiMessage({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleResendCode = async () => {
    if (!emailValid || isSendingOtp || isResending) return;

    setIsResending(true);
    setApiMessage(null);

    try {
      const result = await authService.loginWithEmail(email.trim(), password.trim());
      setCode('');
      setCountdown(RESEND_AFTER_SECONDS);
      setApiMessage({
        type: 'success',
        text: result.detail || `A new verification code has been sent to ${result.email || email.trim()}`,
      });
    } catch (err) {
      setApiMessage({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setIsResending(false);
    }
  };

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== 6 || isVerifyingOtp) return;

    setIsVerifyingOtp(true);
    setApiMessage(null);

    try {
      const res = await authService.verifyEmailOtp(email.trim(), code.trim());

      localStorage.setItem('access_token', res.access_token);
      localStorage.setItem('token_type', res.token_type);
      localStorage.setItem('user_role', res.role);
      localStorage.setItem('kognos_role', JSON.stringify({ id: res.role, label: res.role_display || res.role }));
      localStorage.setItem('kognos_user', res.user?.full_name || res.profile?.name || email.trim());
      localStorage.setItem('user_email', res.user?.email || email.trim());
      if (res.user?.mobile) localStorage.setItem('user_mobile', res.user.mobile);

      if (res.profile) {
        localStorage.setItem('user_profile', JSON.stringify(res.profile));
      } else if (res.user) {
        localStorage.setItem('user_profile', JSON.stringify(res.user));
      } else {
        localStorage.removeItem('user_profile');
      }

      router.push('/dashboard');
    } catch (err) {
      setApiMessage({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  return (
    <div
      className={`relative flex min-h-dvh flex-col font-sans overflow-hidden ${
        isDark ? 'dark bg-[#070d18] text-slate-100' : 'bg-[#eef5f1] text-slate-800'
      }`}
    >
      {/* ========================================================= */}
      {/* 🚀 ADVANCED ERP AURORA & LINEAR GRID ANIMATION (NO DOTS)  */}
      {/* ========================================================= */}
      <style jsx global>{`
        @keyframes erpMesh1 {
          0% {
            transform: translate(0px, 0px) scale(1) rotate(0deg);
          }
          33% {
            transform: translate(80px, -60px) scale(1.15) rotate(120deg);
          }
          66% {
            transform: translate(-50px, 40px) scale(0.9) rotate(240deg);
          }
          100% {
            transform: translate(0px, 0px) scale(1) rotate(360deg);
          }
        }
        @keyframes erpMesh2 {
          0% {
            transform: translate(0px, 0px) scale(1) rotate(0deg);
          }
          33% {
            transform: translate(-90px, 70px) scale(1.18) rotate(-120deg);
          }
          66% {
            transform: translate(60px, -40px) scale(0.95) rotate(-240deg);
          }
          100% {
            transform: translate(0px, 0px) scale(1) rotate(-360deg);
          }
        }
        @keyframes erpMesh3 {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.25;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.25);
            opacity: 0.45;
          }
        }
        @keyframes sweepBeam {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }
          20% {
            opacity: 0.8;
          }
          80% {
            opacity: 0.8;
          }
          100% {
            transform: translateY(1100%);
            opacity: 0;
          }
        }
        @keyframes auraPulse {
          0%, 100% {
            transform: scale(1);
            opacity: 0.4;
          }
          50% {
            transform: scale(1.04);
            opacity: 0.7;
          }
        }
        .anim-erp-mesh-1 {
          animation: erpMesh1 24s ease-in-out infinite;
        }
        .anim-erp-mesh-2 {
          animation: erpMesh2 28s ease-in-out infinite;
        }
        .anim-erp-mesh-3 {
          animation: erpMesh3 16s ease-in-out infinite;
        }
        .anim-sweep-beam {
          animation: sweepBeam 9s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .anim-aura-pulse {
          animation: auraPulse 6s ease-in-out infinite;
        }
      `}</style>

      {/* Layer 1: Architectural Drafting Grid Background */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          backgroundColor: isDark ? '#0b1729' : '#fffaf0',
          backgroundImage: isDark
            ? 'linear-gradient(to right, rgba(255, 189, 59, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 189, 59, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(17, 43, 80, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(17, 43, 80, 0.07) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Top Amber Measuring Tape (matches Interp home screen) */}
      <div
        aria-hidden="true"
        className="relative z-10 w-full h-8 bg-[#ffbd3b] border-b border-[#11213a]/20 overflow-hidden select-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to right, #11213a 0, #11213a 1px, transparent 1px, transparent 12px), repeating-linear-gradient(to right, #11213a 0, #11213a 1.5px, transparent 1.5px, transparent 60px)',
          backgroundSize: '100% 5px, 100% 11px',
          backgroundPosition: 'top left, top left',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="flex justify-between px-6 pt-3.5 text-[10px] font-mono font-semibold text-[#11213a]/85 leading-none">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
      </div>

      {/* Common Public Navbar (matches Interp by Kognos site-plan) */}
      <header className="relative z-10 bg-[#112b50] text-[#fffaf0] border-b-2 border-[#11213a]">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-baseline gap-2.5 shrink-0 no-underline">
            <span className="font-black uppercase tracking-tighter text-white text-[32px] leading-none">
              INTERP
            </span>
            <span className="text-xs font-mono text-[#ffe3a3]">
              by Kognos
            </span>
          </Link>

          <div className="flex items-center gap-8 shrink-0">
            <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-[15px] font-bold text-[#fffaf0]">
              <Link href="/#plan" className="hover:text-[#ffbd3b] transition-colors">
                The plan
              </Link>
              <Link href="/#lot" className="hover:text-[#ffbd3b] transition-colors">
                One lot
              </Link>
              <Link href="/#teams" className="hover:text-[#ffbd3b] transition-colors">
                Teams
              </Link>
              <Link href="/#faq" className="hover:text-[#ffbd3b] transition-colors">
                Questions
              </Link>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <div className="h-10 flex items-center">
                <LanguageSelector />
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center h-12 px-6 border-[1.5px] border-[#ffbd3b] text-[#ffbd3b] text-[15px] font-bold hover:bg-[#ffbd3b] hover:text-[#11213a] transition whitespace-nowrap"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pt-12 pb-24 sm:items-center sm:pt-0">
        
        {/* Blueprint Title-Block Login Card */}
        <div className="relative w-full max-w-sm">
          
          {/* Main Card Surface */}
          <div className="relative w-full rounded-none border-2 border-[#11213a] dark:border-[#ffbd3b]/60 bg-[#fffaf0] dark:bg-[#11213a] overflow-hidden shadow-[8px_8px_0px_0px_rgba(17,43,80,0.95)] dark:shadow-[8px_8px_0px_0px_rgba(255,189,59,0.28)]">
            
            {/* Title-Block Top Bar */}
            <div className="flex items-center justify-between bg-[#11213a] dark:bg-[#0b1729] px-5 py-2.5 text-[#fffaf0] border-b-2 border-[#11213a] dark:border-[#ffbd3b]/40">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#ffbd3b]">
                Access · Portal
              </span>
              <span className="text-[11px] font-mono text-[#ffe3a3]">
                Sheet 1 of 1
              </span>
            </div>

            <div className="p-6 sm:p-8">

            {apiMessage && (
              <div
                className={`mb-5 p-3 rounded-xl text-xs flex items-center gap-2.5 transition-all ${
                  apiMessage.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}
              >
                {apiMessage.type === 'success' ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <span>{apiMessage.text}</span>
              </div>
            )}

            {step === 'credentials' ? (
              /* STEP 1: Enter Email & Password */
              <form onSubmit={handleSendCode} noValidate className="space-y-4">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                    {getT('sign_in', 'Sign in')}
                  </h1>

                  <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-normal">
                    {USE_DIRECT_LOGIN
                      ? 'Enter your email and password to access your dashboard.'
                      : 'Enter your email and password to receive a one-time verification code.'}
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="name@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-slate-500 dark:focus:border-slate-400 focus:ring-1 focus:ring-slate-500 dark:focus:ring-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-10 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-slate-500 dark:focus:border-slate-400 focus:ring-1 focus:ring-slate-500 dark:focus:ring-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!formValid || isSendingOtp}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.99]"
                  style={{ backgroundColor: accent.primary }}
                >
                  {isSendingOtp ? (
                    <>
                      <RefreshCw className="size-3.5 animate-spin" />
                      <span>{USE_DIRECT_LOGIN ? 'Signing in...' : 'Sending verification code...'}</span>
                    </>
                  ) : (
                    <span>{USE_DIRECT_LOGIN ? getT('sign_in', 'Sign in') : 'Send verification code'}</span>
                  )}
                </button>
              </form>
            ) : (
              /* STEP 2: Enter 6-Digit Code */
              <form onSubmit={handleVerify} noValidate>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  {getT('enter_code', 'Enter the code')}
                </h1>
                <p className="mt-1.5 mb-6 text-sm text-slate-500 dark:text-slate-400 leading-normal">
                  Verification code sent to <span className="font-medium text-slate-800 dark:text-slate-200">{email}</span>.
                </p>

                <div>
                  <label
                    htmlFor="code"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {getT('six_digit_code', '6-digit code')}
                  </label>
                  <input
                    id="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-center text-xl tracking-[0.5em] tabular-nums text-slate-900 dark:text-white outline-none focus:border-slate-500 dark:focus:border-slate-400 focus:ring-1 focus:ring-slate-500 dark:focus:ring-slate-400 md:text-xl font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={code.length !== 6 || isVerifyingOtp}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.99]"
                  style={{ backgroundColor: accent.primary }}
                >
                  {isVerifyingOtp ? (
                    <>
                      <RefreshCw className="size-3.5 animate-spin" />
                      <span>{getT('verifying', 'Verifying...')}</span>
                    </>
                  ) : (
                    <span>{getT('verify_open_dashboard', 'Verify and sign in')}</span>
                  )}
                </button>

                {countdown > 0 ? (
                  <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    {getT('resend_countdown', 'You can ask for a new code in {seconds} seconds.').replace('{seconds}', String(countdown))}
                  </p>
                ) : (
                  <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    {getT('resend_prompt', "Didn't receive code?")}{' '}
                    <button
                      type="button"
                      disabled={isResending}
                      onClick={handleResendCode}
                      className="font-medium underline cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                      style={{ color: accent.primary }}
                    >
                      {isResending && <RefreshCw className="size-3 animate-spin" />}
                      <span>{getT('resend', 'Resend code')}</span>
                    </button>
                  </p>
                )}
              </form>
            )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}