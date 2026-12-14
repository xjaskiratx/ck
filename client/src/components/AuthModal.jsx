import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { signupTracking } from '../utils/visitAnalytics';
import { goToThankYou } from '../utils/thankYou';
import { getProductPath } from '../utils/productUrl';

function normalizePhone(input) {
  const digits = input.replace(/\D/g, '');
  return /^91\d{10}$/.test(digits) ? digits.slice(2) : digits.slice(0, 10);
}

export default function AuthModal() {
  const { t } = useLanguage();
  const {
    user,
    otpRequired,
    isAuthModalOpen,
    closeAuthModal,
    completeLogin,
    logout,
    pendingProduct,
  } = useAuth();

  // Buyer sign-in → /thank-you (the ad conversion page); "Continue" there goes back to the product
  // they tapped, or to the page they were on. Staff and admin logins are not leads: they stay put.
  const finishSignIn = (signedInUser, fallbackId) => {
    const returnTo = pendingProduct ? getProductPath(pendingProduct) : window.location.pathname + window.location.search;
    completeLogin(signedInUser);
    if (['staff', 'admin'].includes(signedInUser?.role)) return;
    goToThankYou({ event: 'signin', conversionId: signedInUser?.id || fallbackId, returnTo });
  };

  const [step, setStep] = useState('details'); // 'details' | 'otp' | 'password' (staff login)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [codeChannel, setCodeChannel] = useState(''); // 'whatsapp' | 'sms' | '' (shown on screen)
  const [sending, setSending] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ name: '', phone: '', otp: '' });
  const [resendTimer, setResendTimer] = useState(0);
  const [otpStatus, setOtpStatus] = useState('idle'); // 'idle' | 'verifying' | 'verified'

  const nameInputRef = useRef(null);
  const usernameInputRef = useRef(null);
  const otpBoxRefs = useRef([]);
  const verifyTimersRef = useRef([]);

  const clearVerifyTimers = () => {
    verifyTimersRef.current.forEach((t) => clearTimeout(t));
    verifyTimersRef.current = [];
  };

  // Reset form state whenever modal opens/closes
  useEffect(() => {
    if (isAuthModalOpen) {
      clearVerifyTimers();
      setStep('details');
      setOtpDigits(['', '', '', '', '', '']);
      setGeneratedOtp('');
      setFieldErrors({ name: '', phone: '', otp: '' });
      setResendTimer(0);
      setOtpStatus('idle');
      setLogoutError('');
      setPassword('');
      setShowPassword(false);
    }
    return () => clearVerifyTimers();
  }, [isAuthModalOpen]);

  // Autofocus active input
  useEffect(() => {
    if (!isAuthModalOpen || user) return;
    const timer = setTimeout(() => {
      if (step === 'details') {
        nameInputRef.current?.focus();
      } else if (step === 'password') {
        usernameInputRef.current?.focus();
      } else {
        otpBoxRefs.current[0]?.focus();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [isAuthModalOpen, step, user]);

  // Resend OTP countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  // Close on Escape key
  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const requestCode = async () => {
    setSending(true);
    try {
      const result = await api('/auth/otp/request', { method: 'POST', body: { phone } });
      setGeneratedOtp(result.testCode || '');
      setCodeChannel(result.channel || '');
      setOtpDigits(['', '', '', '', '', '']);
      setFieldErrors({ name: '', phone: '', otp: '' });
      setResendTimer(result.resendAfter);
      setStep('otp');
    } catch (error) {
      setFieldErrors((prev) => ({ ...prev, [step === 'otp' ? 'otp' : 'phone']: error.message }));
    } finally {
      setSending(false);
    }
  };

  const handleSendOtp = (e) => {
    e.preventDefault();
    if (sending) return;
    const trimmedName = name.trim();
    const digits = normalizePhone(phone);
    const nextErrors = { name: '', phone: '', otp: '' };

    if (!trimmedName) {
      nextErrors.name = 'This field is required';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Please enter your full name';
    }

    if (!digits) {
      nextErrors.phone = 'This field is required';
    } else if (digits.length !== 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number';
    }

    if (nextErrors.name || nextErrors.phone) {
      setFieldErrors(nextErrors);
      return;
    }

    // OTP switched off on the server: sign straight in with name + number.
    // The Guest demo number (0000000000) still uses the code flow.
    if (!otpRequired && digits !== '0000000000') {
      void quickSignIn(trimmedName, digits);
      return;
    }
    void requestCode();
  };

  const quickSignIn = async (trimmedName, digits) => {
    setSending(true);
    let needsCode = false;
    try {
      const { user: signedInUser } = await api('/auth/quick-signin', {
        method: 'POST', body: { name: trimmedName, phone: digits, ...signupTracking() },
      });
      finishSignIn(signedInUser, digits);
    } catch (error) {
      // Staff/admin numbers always need a login code (sent on WhatsApp): switch to the code step.
      if (error.status === 428) needsCode = true;
      else setFieldErrors((prev) => ({ ...prev, phone: error.message }));
    } finally {
      setSending(false);
    }
    if (needsCode) await requestCode();
  };

  // Staff / admin: username + password (accounts are made by the admin on /staff/team).
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (sending) return;
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername || !password) {
      setFieldErrors((prev) => ({ ...prev, password: 'Enter your username and password.' }));
      return;
    }
    setSending(true);
    try {
      const { user: signedInUser } = await api('/auth/password-login', {
        method: 'POST', body: { username: cleanUsername, password },
      });
      setPassword('');
      completeLogin(signedInUser);
    } catch (error) {
      setFieldErrors((prev) => ({ ...prev, password: error.message }));
    } finally {
      setSending(false);
    }
  };

  const showStep = (next) => {
    setFieldErrors({ name: '', phone: '', otp: '', password: '' });
    setStep(next);
  };

  const handleResendOtp = () => {
    if (sending || resendTimer > 0 || otpStatus !== 'idle') return;
    void requestCode();
  };

  const submitOtpCode = async (codeString) => {
    if (otpStatus !== 'idle') return;
    const cleanedOtp = codeString.replace(/\D/g, '');
    if (!cleanedOtp) {
      setFieldErrors((prev) => ({ ...prev, otp: 'This field is required' }));
      return;
    }
    if (cleanedOtp.length !== 6) {
      setFieldErrors((prev) => ({ ...prev, otp: 'Please enter the 6-digit OTP' }));
      return;
    }
    setFieldErrors({ name: '', phone: '', otp: '' });
    setOtpStatus('verifying');

    try {
      const { user: verifiedUser } = await api('/auth/otp/verify', {
        method: 'POST', body: { name, phone, code: cleanedOtp, ...signupTracking() },
      });
      setOtpStatus('verified');
      const reducedMotion = typeof window !== 'undefined'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const timer = setTimeout(() => {
        finishSignIn(verifiedUser, phone);
      }, reducedMotion ? 180 : 950);
      verifyTimersRef.current.push(timer);
    } catch (error) {
      setOtpStatus('idle');
      setFieldErrors((prev) => ({ ...prev, otp: error.message }));
    }
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    submitOtpCode(otpDigits.join(''));
  };

  const handleOtpBoxChange = (index, rawVal) => {
    if (otpStatus !== 'idle') return;
    const digitsOnly = rawVal.replace(/\D/g, '');
    if (fieldErrors.otp) {
      setFieldErrors((prev) => ({ ...prev, otp: '' }));
    }

    // Handle paste or multi-char input inside a box
    if (digitsOnly.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 6 - index && i < digitsOnly.length; i++) {
        next[index + i] = digitsOnly[i];
      }
      setOtpDigits(next);
      const nextFocus = Math.min(index + digitsOnly.length, 5);
      otpBoxRefs.current[nextFocus]?.focus();
      const joined = next.join('');
      if (joined.length === 6) {
        submitOtpCode(joined);
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = digitsOnly;
    setOtpDigits(next);

    if (digitsOnly && index < 5) {
      otpBoxRefs.current[index + 1]?.focus();
    }

    const joined = next.join('');
    if (digitsOnly && index === 5 && joined.length === 6) {
      submitOtpCode(joined);
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (otpStatus !== 'idle') return;
    if (e.key === 'Backspace') {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = '';
        setOtpDigits(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = '';
        setOtpDigits(next);
        otpBoxRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpBoxRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpBoxRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    if (otpStatus !== 'idle') return;
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    setFieldErrors((prev) => ({ ...prev, otp: '' }));
    const focusIdx = Math.min(pasted.length, 5);
    otpBoxRefs.current[focusIdx]?.focus();
    if (pasted.length === 6) {
      submitOtpCode(pasted);
    }
  };

  const normalizedPhone = normalizePhone(phone);
  const maskedPhone = normalizedPhone.length >= 2
    ? `${'x'.repeat(Math.max(0, normalizedPhone.length - 2))}${normalizedPhone.slice(-2)}`
    : normalizedPhone;

  const content = (
    <>
      {user ? (
        <div className="auth-account-view">
          <h3 className="modal-title" id="authModalTitle">
            {t("Welcome,")} {user.name}
          </h3>

          <div className="auth-profile-card">
            <div className="auth-profile-row">
              <span className="auth-profile-label">{t("Full Name")}</span>
              <span className="auth-profile-val">{user.name}</span>
            </div>
            {user.phone && (
              <div className="auth-profile-row">
                <span className="auth-profile-label">{t("PHONE NUMBER")}</span>
                <span className="auth-profile-val">{user.phone}</span>
              </div>
            )}
            {user.username && (
              <div className="auth-profile-row">
                <span className="auth-profile-label">{t("USERNAME")}</span>
                <span className="auth-profile-val">{user.username}</span>
              </div>
            )}
            <div className="auth-profile-row">
              <span className="auth-profile-label">{t("STATUS")}</span>
              <span className="auth-verified-badge">{user.phoneVerified === false || !user.phone ? t("Signed in") : t("OTP Verified")}</span>
            </div>
          </div>

          <div className="auth-actions">
            {['staff', 'admin'].includes(user.role) && window.location.pathname !== '/staff/inquiries' && (
              <a href="/staff/inquiries" target="_blank" rel="noopener noreferrer" className="btn btn-primary auth-submit-btn">{t("Staff inquiry queue")}</a>
            )}
            {user.role === 'admin' && window.location.pathname !== '/staff/team' && (
              <a href="/staff/team" className="btn btn-primary auth-submit-btn">{t("Staff accounts")}</a>
            )}
            <button
              type="button"
              className="btn btn-primary auth-submit-btn"
              onClick={closeAuthModal}
            >
              {t("Continue Browsing")}
            </button>
            <button
              type="button"
              className="auth-logout-btn"
              onClick={() => {
                setLogoutError('');
                logout().catch((error) => setLogoutError(error.message));
              }}
            >
              {t("Log Out")}
            </button>
          </div>
          {logoutError && <p className="auth-error" role="alert">{t(logoutError)}</p>}
        </div>
      ) : step === 'details' ? (
        <form key="step-details" className="auth-form auth-step-fade" onSubmit={handleSendOtp} noValidate>
          <h3 className="modal-title" id="authModalTitle">{t("Sign in")}</h3>

          <div className="auth-field">
            <label htmlFor="auth-name" className="auth-label">
              {t("Full Name")}
            </label>
            <input
              ref={nameInputRef}
              id="auth-name"
              type="text"
              className={`auth-input auth-name-input ${fieldErrors.name ? 'auth-input-error' : ''}`}
              placeholder={t("e.g. Rajesh Sharma")}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
              }}
              autoComplete="name"
              aria-invalid={Boolean(fieldErrors.name)}
              required
            />
            <div className={`auth-error-wrap ${fieldErrors.name ? 'is-open' : ''}`}>
              <div className="auth-error-inner">
                <p className="auth-error" role="alert">{t(fieldErrors.name)}</p>
              </div>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="auth-phone" className="auth-label">
              {t("Phone Number")}
            </label>
            <div className={`auth-phone-wrap ${fieldErrors.phone ? 'auth-input-error' : ''}`}>
              <span className="auth-phone-prefix">+91</span>
              <input
                id="auth-phone"
                type="tel"
                inputMode="numeric"
                className="auth-input auth-phone-input"
                placeholder={t("10-digit mobile number")}
                value={phone}
                onChange={(e) => {
                  setPhone(normalizePhone(e.target.value));
                  if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                }}
                autoComplete="tel-national"
                aria-invalid={Boolean(fieldErrors.phone)}
                required
              />
            </div>
            <div className={`auth-error-wrap ${fieldErrors.phone ? 'is-open' : ''}`}>
              <div className="auth-error-inner">
                <p className="auth-error" role="alert">{t(fieldErrors.phone)}</p>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary auth-submit-btn" disabled={sending}>
            {otpRequired
              ? (sending ? t("Sending…") : t("Send OTP"))
              : (sending ? t("Signing in…") : t("Continue"))}
          </button>

          <button type="button" className="auth-inline-link auth-alt-link" onClick={() => showStep('password')}>
            {t("Staff login (username)")}
          </button>
        </form>
      ) : step === 'password' ? (
        <form key="step-password" className="auth-form auth-step-fade" onSubmit={handlePasswordLogin} noValidate>
          <h3 className="modal-title" id="authModalTitle">{t("Staff login")}</h3>

          <div className="auth-field">
            <label htmlFor="auth-username" className="auth-label">{t("Username")}</label>
            <input
              ref={usernameInputRef}
              id="auth-username"
              type="text"
              className="auth-input"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
              }}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">{t("Password")}</label>
            <div className="auth-password-wrap">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                className={`auth-input ${fieldErrors.password ? 'auth-input-error' : ''}`}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? t("Hide") : t("Show")}
              </button>
            </div>
            <div className={`auth-error-wrap ${fieldErrors.password ? 'is-open' : ''}`}>
              <div className="auth-error-inner">
                <p className="auth-error" role="alert">{t(fieldErrors.password || '')}</p>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary auth-submit-btn" disabled={sending}>
            {sending ? t("Signing in…") : t("Log in")}
          </button>

          <button type="button" className="auth-inline-link auth-alt-link" onClick={() => showStep('details')}>
            {t("Customer sign-in (name + mobile)")}
          </button>
        </form>
      ) : (
        <form key="step-otp" className="auth-form auth-step-fade" onSubmit={handleVerifyOtp} noValidate>
          <h3 className="modal-title auth-otp-merged-title" id="authModalTitle">
            {generatedOtp
              ? t("Enter the 6-digit code")
              : `${t(codeChannel === 'whatsapp' ? "Please enter the 6-digit code we sent on WhatsApp to" : "Please enter the 6-digit code we sent to")} ${maskedPhone}`}
          </h3>
          <div className="auth-change-row">
            <button
              type="button"
              className="auth-inline-link"
              disabled={otpStatus !== 'idle'}
              onClick={() => {
                setStep('details');
                setFieldErrors({ name: '', phone: '', otp: '' });
              }}
            >
              {t("Change phone number")}
            </button>
          </div>

          {otpStatus === 'idle' ? (
            <>
              {generatedOtp && <div className="auth-code-preview">
                <span>{t("Verification code")} <strong>{generatedOtp}</strong></span>
                <button
                  type="button"
                  className="auth-inline-link"
                  onClick={() => {
                    const digits = generatedOtp.split('');
                    setOtpDigits(digits);
                    setFieldErrors((prev) => ({ ...prev, otp: '' }));
                    otpBoxRefs.current[5]?.focus();
                    const t = setTimeout(() => {
                      submitOtpCode(generatedOtp);
                    }, 450);
                    verifyTimersRef.current.push(t);
                  }}
                >
                  {t("Auto-fill")}
                </button>
              </div>}

              <div className="auth-field">
                <div
                  className="auth-otp-boxes"
                  role="group"
                  aria-label={t("6-digit verification code")}
                  onPaste={handleOtpPaste}
                >
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpBoxRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      className={`auth-otp-box ${fieldErrors.otp ? 'auth-input-error' : ''}`}
                      value={digit}
                      onChange={(e) => handleOtpBoxChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      aria-label={`Digit ${idx + 1}`}
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    />
                  ))}
                </div>
                <div className={`auth-error-wrap ${fieldErrors.otp ? 'is-open' : ''}`}>
                  <div className="auth-error-inner">
                    <p className="auth-error" role="alert">{t(fieldErrors.otp)}</p>
                  </div>
                </div>
              </div>

              <button type="submit" className="btn btn-primary auth-submit-btn">
                {t("Verify & Continue")}
              </button>

              <div className="auth-resend-row">
                {resendTimer > 0 ? (
                  <span className="auth-resend-wait">{t("Resend OTP in")} {resendTimer}s</span>
                ) : (
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={handleResendOtp}
                  >
                    {t("Resend OTP")}
                  </button>
                )}
              </div>
            </>
          ) : (
            <div key="step-verify" className="auth-verify-status auth-step-fade" aria-live="polite">
              <div className="auth-status-stage">
                {otpStatus === 'verified' && (
                  <div className="auth-bubbles" aria-hidden="true">
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
                      <span
                        key={deg}
                        className={`auth-bubble auth-bubble-${i}`}
                        style={{ '--bubble-angle': `${deg}deg` }}
                      />
                    ))}
                  </div>
                )}
                <div className={`auth-status-circle ${otpStatus === 'verified' ? 'is-verified' : 'is-verifying'}`}>
                  {otpStatus === 'verifying' ? (
                    <span className="auth-spinner" />
                  ) : (
                    <svg
                      className="auth-checkmark"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
              <p className="auth-status-text">
                {otpStatus === 'verifying' ? t("Verifying code...") : t("Verified")}
              </p>
            </div>
          )}
        </form>
      )}
    </>
  );

  return (
    <div
      className="modal-backdrop open auth-modal-backdrop"
      id="authModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="authModalTitle"
      onClick={closeAuthModal}
    >
      <div
        className={`modal-card auth-modal-card ${
          !user && step === 'otp' ? 'is-otp-step' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          aria-label={t("Close login modal")}
          onClick={closeAuthModal}
        >
          ✕
        </button>

        {content}
      </div>
    </div>
  );
}
