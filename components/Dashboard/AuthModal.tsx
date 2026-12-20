'use client';

import { useCallback, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { createClient, clearSupabaseAuthCookies } from '@/utils/supabase/client';
import SawaflixLogo from '@/components/SawaflixLogo';
import { useTheme } from '@/components/ThemeProvider';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            auto_select: boolean;
            cancel_on_tap_outside: boolean;
          }) => void;
          renderButton: (element: HTMLElement | null, options: {
            theme: 'outline' | 'filled_black';
            size: 'large';
            width: number;
            text: 'continue_with';
            shape: 'rectangular';
            logo_alignment: 'left';
          }) => void;
        };
      };
    };
  }
}

interface GoogleCredentialResponse {
  credential?: string;
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated?: (userId: string) => void | Promise<void>;
  /** Optional contextual message, e.g. "to like this video" */
  promptMessage?: string;
}

export default function AuthModal({ isOpen, onClose, onAuthenticated, promptMessage = 'to continue on SawaFlix' }: AuthModalProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { theme } = useTheme();

  const handleGoogleCredential = useCallback(async (credentialResponse: GoogleCredentialResponse) => {
    setError(null);
    clearSupabaseAuthCookies();

    if (!credentialResponse.credential) {
      setError('Unable to continue with Google right now. Please try again.');
      return;
    }

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: credentialResponse.credential,
      });

      if (signInError || !data.user) {
        throw signInError || new Error('No user returned from Supabase');
      }

      // Enrich public.users row with metadata from Google OAuth ID token
      const meta = data.user.user_metadata ?? {};
      const { error: syncError } = await supabase.from('users').upsert(
        {
          id: data.user.id,
          email: data.user.email,
          username: meta.full_name || meta.name || data.user.email?.split('@')[0] || 'User',
          profile_image_url: meta.avatar_url || meta.picture || null,
          verification_status: 'approved',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (syncError) console.error('Profile sync warning:', syncError.message);

      await onAuthenticated?.(data.user.id);
      router.refresh();
      onClose();
    } catch (err: unknown) {
      console.error('Google Sign-In Error:', err);
      setError(err instanceof Error ? err.message : 'Unable to continue with Google right now. Please try again.');
    }
  }, [onAuthenticated, onClose, router]);

  // Initialize Google Sign-In button when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const initializeGoogleSignIn = () => {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
      if (!clientId || !window.google) return;

      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        window.google.accounts.id.renderButton(
          document.getElementById('google-signin-button'),
          {
            theme: theme === 'dark' ? 'filled_black' : 'outline',
            size: 'large',
            width: Math.max(260, Math.min(350, window.innerWidth - 48)),
            text: 'continue_with',
            shape: 'rectangular',
            logo_alignment: 'left',
          }
        );
      } catch (err) {
        console.error('Failed to initialize Google Sign-In:', err);
      }
    };

    // Load Google Sign-In script if not already loaded
    if (!window.google) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initializeGoogleSignIn;
      document.body.appendChild(script);
    } else {
      initializeGoogleSignIn();
    }
  }, [handleGoogleCredential, isOpen, theme]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-end justify-center p-0 sm:items-center sm:p-4">
          {/* Backdrop */}
          <motion.div
            key="auth-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className={`fixed inset-0 cursor-pointer backdrop-blur-md ${theme === 'dark' ? 'bg-[#090714]/80' : 'bg-slate-950/35'}`}
          />

          {/* Modal Card */}
          <motion.div
            key="auth-modal-card"
            initial={{ opacity: 0, y: 32, scale: 1 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 1 }}
            transition={{ type: 'spring', damping: 28, stiffness: 340 }}
            className={`relative z-10 flex max-h-[92dvh] w-full flex-col items-center overflow-y-auto rounded-t-[28px] border p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-18px_70px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:w-full sm:max-w-[390px] sm:rounded-2xl sm:p-7 ${theme === 'dark' ? 'border-white/15 border-b-0 bg-[#100d1e]/98 text-white sm:border-b' : 'border-slate-200 border-b-0 bg-white/98 text-slate-950 sm:border-b'}`}
          >
            <div className="mb-3 h-1 w-10 rounded-full bg-current opacity-20 sm:hidden" aria-hidden="true" />
            {/* Close button */}
            <button
              onClick={onClose}
              className={`absolute right-4 top-4 z-30 cursor-pointer rounded-lg p-2 transition-colors ${theme === 'dark' ? 'text-white/60 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-900/5 hover:text-slate-950'}`}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            {/* Logo */}
            <div className="relative mb-5 flex h-10 w-full items-center justify-center">
              <SawaflixLogo className="scale-90" theme={theme} />
            </div>

            {/* Heading & Subtitle */}
            <div className="mb-6 space-y-2 text-center">
              <p className={`mb-1 text-[9px] font-bold uppercase tracking-[0.24em] ${theme === 'dark' ? 'text-white/55' : 'text-slate-500'}`}>SawaFlix <span className="px-1 opacity-35">/</span> Cameroon</p>
              <h2 className="text-xl font-black tracking-tight sm:text-[22px]">
                Sign in {promptMessage}
              </h2>
              <p className={`mx-auto max-w-[280px] text-xs leading-relaxed sm:text-[13px] ${theme === 'dark' ? 'text-white/65' : 'text-slate-600'}`}>
                Join thousands watching and sharing authentic Cameroonian entertainment.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div className={`mb-4 w-full rounded-lg border px-3 py-2 text-center text-xs font-medium ${theme === 'dark' ? 'border-white/15 bg-white/[0.06] text-white/80' : 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                {error}
              </div>
            )}

            <div className="relative mb-5 w-full">
              <div id="google-signin-button" className="w-full" />
            </div>

            <p className={`text-center text-[11px] leading-relaxed ${theme === 'dark' ? 'text-white/55' : 'text-slate-500'}`}>
              By continuing, you agree to our{' '}
              <a href="/terms" className={`font-semibold transition-colors hover:underline ${theme === 'dark' ? 'text-white/80 hover:text-white' : 'text-slate-800 hover:text-slate-950'}`} target="_blank" rel="noreferrer">Terms</a>{' '}and{' '}
              <a href="/privacy" className={`font-semibold transition-colors hover:text-white hover:underline ${theme === 'dark' ? 'text-white/80 hover:text-white' : 'text-slate-800 hover:text-slate-950'}`} target="_blank" rel="noreferrer">Privacy Policy</a>.
            </p>

            <div className={`pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)] ${theme === 'dark' ? 'opacity-[0.08]' : 'opacity-[0.045]'}`} style={{ backgroundImage: "url('/logos_and_pwas/sawai.svg')", backgroundSize: '360px auto', backgroundRepeat: 'repeat' }} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
