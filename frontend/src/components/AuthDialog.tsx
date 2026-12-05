import { useEffect, useId, useRef, useState } from 'react';
import { loginUser, oauthLogin, registerUser, type AuthUser } from '../api/auth';

export type UserSession = AuthUser;

interface AuthDialogProps {
  open: boolean;
  initialMode: 'signin' | 'signup';
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

export function AuthDialog({ open, initialMode, onClose, onSuccess }: AuthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [method, setMethod] = useState<'email' | 'mobile'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setMode(initialMode);
      setMethod('email');
      setError(null);
      setShowPassword(false);
      setIsSubmitting(false);
      if (!dialog.open) {
        dialog.showModal();
      }
      firstInputRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, initialMode]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  const handleProviderSignIn = async (provider: 'Google' | 'GitHub') => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await oauthLogin({
        provider,
        name: `${provider} Member`,
        identifier: `${provider.toLowerCase()}.member@daytask.app`,
      });
      onSuccess(res.user);
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to sign in with ${provider}.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (mode === 'signup' && !trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    const identifier =
      method === 'email' ? email.trim() : mobile.replace(/[^\d+]/g, '');

    if (method === 'email' && (!identifier || !identifier.includes('@'))) {
      setError('Please enter a valid email address.');
      return;
    }
    if (method === 'mobile' && identifier.length < 8) {
      setError('Please enter a valid mobile number.');
      return;
    }
    if (method === 'email' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (method === 'mobile' && password.length < 4) {
      setError('Please enter a 4+ digit PIN or passcode.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res =
        mode === 'signup'
          ? await registerUser({
              name: trimmedName,
              identifier,
              password,
              provider: method.toUpperCase(),
            })
          : await loginUser({ identifier, password });
      onSuccess(res.user);
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="task-dialog auth-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <div>
          <span className="sage-pill">
            {mode === 'signup' ? 'Start with Free · $0/mo' : 'Welcome Back'}
          </span>
          <h1 id={titleId} className="dialog-title">
            {mode === 'signup' ? 'Create your DayTask account' : 'Sign In to DayTask'}
          </h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close dialog"
          onClick={() => dialogRef.current?.close()}
        >
          ✕
        </button>
      </div>

      {/* Sign In / Sign Up Switcher inside modal */}
      <div className="auth-tabs" role="tablist" aria-label="Account mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          className={`mode-btn ${mode === 'signin' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('signin');
            setError(null);
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          className={`mode-btn ${mode === 'signup' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('signup');
            setError(null);
          }}
        >
          Sign Up (Free)
        </button>
      </div>

      {/* Quick OAuth Sign-In Methods */}
      <div className="oauth-grid">
        <button
          type="button"
          className="btn btn-secondary oauth-btn"
          disabled={isSubmitting}
          onClick={() => handleProviderSignIn('Google')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary oauth-btn"
          disabled={isSubmitting}
          onClick={() => handleProviderSignIn('GitHub')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
          </svg>
          <span>Continue with GitHub</span>
        </button>
      </div>

      <div className="auth-divider">
        <span>or continue with</span>
      </div>

      {/* Email vs Mobile Number Method Switcher */}
      <div className="method-pills" role="group" aria-label="Sign in method">
        <button
          type="button"
          className={`method-pill ${method === 'email' ? 'is-active' : ''}`}
          onClick={() => {
            setMethod('email');
            setError(null);
          }}
        >
          Email
        </button>
        <button
          type="button"
          className={`method-pill ${method === 'mobile' ? 'is-active' : ''}`}
          onClick={() => {
            setMethod('mobile');
            setError(null);
          }}
        >
          Mobile Number
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {mode === 'signup' && (
          <div className="form-field">
            <label htmlFor="auth-name">Full name</label>
            <input
              id="auth-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Morgan"
            />
          </div>
        )}

        {method === 'email' ? (
          <div className="form-field">
            <label htmlFor="auth-email">Email address</label>
            <input
              ref={firstInputRef}
              id="auth-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>
        ) : (
          <div className="form-field">
            <label htmlFor="auth-mobile">Mobile number</label>
            <input
              ref={firstInputRef}
              id="auth-mobile"
              name="mobile"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
        )}

        <div className="form-field">
          <div className="password-label-row">
            <label htmlFor="auth-password">
              {method === 'email' ? 'Password' : 'Passcode / PIN'}
            </label>
            <button
              type="button"
              className="btn-ghost btn-xs"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={method === 'email' ? 8 : 4}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={method === 'email' ? 'At least 8 characters' : '4+ digit PIN'}
          />
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Free Account'
                : 'Sign In'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
