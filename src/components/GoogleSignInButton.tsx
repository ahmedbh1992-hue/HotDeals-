import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getText } from '../data/translations';
import { getAuthErrorMessage, signInWithGoogle } from '../services/authService';
import { Language, UserProfile } from '../types';

interface GoogleSignInButtonProps {
  lang: Language;
  onSuccess: (profile: UserProfile) => void;
  onError?: (message: string) => void;
  className?: string;
  fullWidth?: boolean;
  compact?: boolean;
}

export function GoogleSignInButton({
  lang,
  onSuccess,
  onError,
  className = '',
  fullWidth = true,
  compact = false,
}: GoogleSignInButtonProps) {
  const t = getText(lang);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handlePageShow = () => {
      setLoading(false);
      setStatusMessage(null);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await signInWithGoogle(lang);
      if (result.status === 'signed_in') {
        onSuccess(result.profile);
        setLoading(false);
        return;
      }
      // Redirect fallback triggered (mobile/PWA/blocked popup)
      setStatusMessage(t.auth.googleRedirecting);
    } catch (err) {
      const message = getAuthErrorMessage(err, lang);
      setErrorMessage(message);
      onError?.(message);
      setLoading(false);
    }
  };

  return (
    <div className={`${fullWidth ? 'w-full' : 'inline-flex flex-col'} min-w-0 space-y-2`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className={`${fullWidth ? 'w-full' : 'w-auto px-4'} ${
          compact ? 'h-10 text-xs' : 'h-11 text-sm'
        } rounded-xl bg-white hover:bg-zinc-100 active:scale-[0.99] text-zinc-900 font-bold border border-white/20 shadow-md shadow-black/25 flex items-center justify-center gap-2.5 transition-all disabled:opacity-75 disabled:cursor-wait ${className}`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-zinc-700 shrink-0" />
        ) : (
          <GoogleIcon className="w-4 h-4 shrink-0" />
        )}
        <span className="truncate">
          {loading ? t.auth.googleLoading : t.auth.googleBtn}
        </span>
      </button>

      {statusMessage && (
        <p
          role="status"
          className="text-xs text-amber-200 bg-amber-500/12 border border-amber-400/30 rounded-xl px-3.5 py-2 text-start break-words"
        >
          {statusMessage}
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2 text-start whitespace-pre-line break-words leading-relaxed"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}

function GoogleIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
