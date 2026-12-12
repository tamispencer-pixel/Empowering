import React, { useState } from 'react';
import { auth } from '../firebase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { LogIn, Loader2, AlertCircle, Shield, Lock, KeyRound, CheckCircle2 } from 'lucide-react';
import APWTHLogo from './APWTHLogo';
import CredentialTrustBar from './CredentialTrustBar';
import { BRAND, SYSTEM_DIAGNOSTIC } from '../constants/branding';
import { isVerifiedAdmin } from '../utils/firebaseSecurity';

interface LoginFormProps {
  onSuccess: () => void;
}

const APPROVED_ADMIN_EMAILS: string[] = [SYSTEM_DIAGNOSTIC.primaryAdminEmail];

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);

      if (!isVerifiedAdmin(result.user)) {
        await signOut(auth);
        setError(`Access Denied: Sign in strictly with verified organizational account ${SYSTEM_DIAGNOSTIC.primaryAdminEmail}. Personal Gmail, unverified accounts, legacy employer, and third-party vendor emails are strictly excluded.`);
        return;
      }

      onSuccess();
    } catch (err: any) {
      console.error('Google Sign-In error:', err);
      let message = 'Google Sign-In could not be completed. Please try again.';
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        message = 'Sign-in window was closed before completing authentication. Click "Sign In with Google" to try again.';
      } else if (err.code === 'auth/popup-blocked') {
        message = 'Your browser blocked the Google Sign-In popup. Please allow popups for this site and click "Sign In with Google" again.';
      } else if (err.code === 'auth/unauthorized-domain') {
        message = 'This domain is not yet allowlisted in Firebase Authentication Authorized Domains. Please verify Firebase Console Auth settings.';
      } else if (err.code === 'auth/operation-not-allowed') {
        message = 'Google Sign-In provider is not enabled in Firebase Authentication Console.';
      }
      setError(message);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();

    if (isResetMode) {
      if (!normalizedEmail) {
        setError('Please enter your authorized administrator email address to receive a password reset link.');
        setLoading(false);
        return;
      }

      if (!APPROVED_ADMIN_EMAILS.includes(normalizedEmail)) {
        setError('Access Denied: Only authorized APWTH™ administrator accounts are eligible for password recovery.');
        setLoading(false);
        return;
      }

      try {
        await sendPasswordResetEmail(auth, normalizedEmail);
        setResetSent(true);
        setError(null);
      } catch (err: any) {
        console.error(err);
        let resetMsg = 'Failed to send password reset email. Please verify your administrator email or sign in using Google above.';
        if (err.code === 'auth/invalid-email') {
          resetMsg = 'Please enter a valid email address.';
        } else if (err.code === 'auth/user-not-found') {
          resetMsg = 'No Email/Password credential exists yet for that account. Please use the "Sign In with Google" button above.';
        } else if (err.code === 'auth/operation-not-allowed') {
          resetMsg = 'Email & Password authentication is not enabled in Firebase Console. Please use "Sign In with Google" above.';
        } else if (err.code === 'auth/too-many-requests') {
          resetMsg = 'Too many password reset requests. Please wait a few minutes before trying again.';
        }
        setError(resetMsg);
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const user = userCredential.user;

      if (!isVerifiedAdmin(user)) {
        await signOut(auth);
        setError(
          user.email?.toLowerCase() === SYSTEM_DIAGNOSTIC.primaryAdminEmail && !user.emailVerified
            ? 'Access Denied: Your email address is not verified. Please use "Sign In with Google" above to authenticate with a verified organizational credential.'
            : 'Access Denied: This account is not authorized as an APWTH™ administrator.'
        );
        return;
      }

      onSuccess();
    } catch (err: any) {
      console.error(err);
      let message = 'An error occurred during authentication. Try signing in with Google above.';
      if (err.code === 'auth/operation-not-allowed') {
        message = 'Email & Password sign-in is not enabled in Firebase Console. Please click "Sign In with Google" above to sign back in immediately.';
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        message = 'Invalid credentials or this account uses Google Sign-In. Click "Sign In with Google" above or use "Forgot Password?" below.';
      } else if (err.code === 'auth/wrong-password') {
        message = 'Incorrect password. Use "Sign In with Google" above or click "Forgot Password?" below to recover access.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please enter a valid administrator email address.';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Too many failed login attempts. Access temporarily locked for security. Please use "Sign In with Google" or try again later.';
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md w-full mx-auto animate-fade-in">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <APWTHLogo className="h-16 w-16" showText={false} />
        <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-emerald-700 mt-1 flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-emerald-600" />
          <span>{BRAND.acronym} Secure Portal · Est. {BRAND.foundedYear}</span>
        </div>
        <h2 className="text-xl font-bold font-sans text-slate-800 tracking-tight mt-1">
          {isResetMode ? 'Reset Administrator Password' : `${BRAND.acronym} · Admin Sign In`}
        </h2>
        <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
          {isResetMode
            ? 'Enter your authorized APWTH™ administrator email address to receive an official, encrypted Firebase password reset link.'
            : 'Authorized personnel only. Access to confidential client records, court diversion rosters, and compliance dashboards is strictly monitored and audited.'}
        </p>
      </div>

      {resetSent ? (
        <div className="space-y-4 w-full text-center">
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs space-y-2 text-left">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Password Reset Email Sent
            </div>
            <p>
              A secure Firebase password reset link has been sent to your authorized administrator email inbox. Please check your inbox (and spam/junk folder) to recover access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { setIsResetMode(false); setResetSent(false); setError(null); }}
            className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
          >
            <LogIn className="h-4 w-4" /> Return to Administrator Sign In
          </button>
        </div>
      ) : (
        <>
          {error && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 p-3.5 rounded-xl w-full mb-4 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {!isResetMode && (
            <div className="w-full space-y-4 mb-5">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50 shadow-sm border border-slate-700"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Sign In with Google (Recommended)</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="shrink mx-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Or sign in with email &amp; password
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Authorized Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="director@apwth.org"
                required
                className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            {!isResetMode && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  <button
                    id="btn-forgot-password"
                    type="button"
                    onClick={() => { setIsResetMode(true); setError(null); }}
                    className="text-[11px] text-emerald-700 hover:text-emerald-800 hover:underline font-semibold focus:outline-none cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 shadow-sm"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isResetMode ? (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>Send Password Reset Email</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Authenticate &amp; Access Dashboard</span>
                </>
              )}
            </button>

            {isResetMode && (
              <button
                type="button"
                onClick={() => { setIsResetMode(false); setError(null); }}
                className="w-full py-2 px-3 text-xs text-slate-600 hover:text-slate-800 font-semibold focus:outline-none cursor-pointer text-center"
              >
                Back to Sign In
              </button>
            )}
          </form>
        </>
      )}

      <div className="mt-6 pt-4 border-t border-slate-100 w-full text-center space-y-2">
        <CredentialTrustBar tone="light" compact className="justify-center" />
        <p className="text-[11px] text-slate-400">
          Authorized access uses <span className="font-mono text-slate-600">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span> only. Personal Gmail, former-employer, and consumer cloud emails remain strictly separated.
        </p>
        <div className="flex items-center justify-center gap-2 text-[10px] font-semibold text-emerald-700">
          <a href="#privacy" className="hover:underline">Privacy Policy</a>
          <span>·</span>
          <a href="#terms" className="hover:underline">Terms &amp; Conditions</a>
        </div>
      </div>
    </div>
  );
}
