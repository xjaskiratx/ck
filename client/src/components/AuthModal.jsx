import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

function normalizePhone(input) {
  return input.replace(/\D/g, '').slice(0, 10);
}

export default function AuthModal({ staffPortal = false }) {
  const {
    user,
    isAuthModalOpen,
    pendingProduct,
    closeAuthModal,
    completeLogin,
    logout,
  } = useAuth();

  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('guest');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [sending, setSending] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ name: '', phone: '', otp: '' });
  const [resendTimer, setResendTimer] = useState(0);
  const [otpStatus, setOtpStatus] = useState('idle'); // 'idle' | 'verifying' | 'verified'

  const nameInputRef = useRef(null);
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
      setRole('guest');
      setOtpDigits(['', '', '', '', '', '']);
      setGeneratedOtp('');
      setFieldErrors({ name: '', phone: '', otp: '' });
      setResendTimer(0);
      setOtpStatus('idle');
      setLogoutError('');
    }
    return () => clearVerifyTimers();
  }, [isAuthModalOpen]);

  // Autofocus active input
  useEffect(() => {
    if (!isAuthModalOpen || user) return;
    const timer = setTimeout(() => {
      if (step === 'details') {
        nameInputRef.current?.focus();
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
      const result = await api('/auth/otp/request', { method: 'POST', body: { phone, role } });
      setGeneratedOtp(result.testCode || '');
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

    void requestCode();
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
        method: 'POST', body: { name, phone, code: cleanedOtp, role },
      });
      setOtpStatus('verified');
      completeLogin(verifiedUser);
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

  const pendingTitle = pendingProduct?.title || pendingProduct?.categoryName;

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
          aria-label="Close login modal"
          onClick={closeAuthModal}
        >
          ✕
        </button>

        {user ? (
          <div className="auth-account-view">
            <span className="auth-eyebrow">WHOLESALE BUYER PORTAL</span>
            <h3 className="modal-title" id="authModalTitle">
              Welcome, {user.name}
            </h3>
            <p className="modal-desc">
              Your session is verified and active for full catalogue &amp; pricing access.
            </p>

            <div className="auth-profile-card">
              <div className="auth-profile-row">
                <span className="auth-profile-label">BUYER NAME</span>
                <span className="auth-profile-val">{user.name}</span>
              </div>
              <div className="auth-profile-row">
                <span className="auth-profile-label">PHONE NUMBER</span>
                <span className="auth-profile-val">{user.phone}</span>
              </div>
              <div className="auth-profile-row">
                <span className="auth-profile-label">STATUS</span>
                <span className="auth-verified-badge">OTP Verified</span>
              </div>
            </div>

            <div className="auth-actions">
              {['staff', 'admin'].includes(user.role) && window.location.pathname !== '/staff/inquiries' && (
                <a href="/staff/inquiries" className="btn btn-primary auth-submit-btn">Staff inquiry queue</a>
              )}
              <button
                type="button"
                className="btn btn-primary auth-submit-btn"
                onClick={closeAuthModal}
              >
                Continue Browsing
              </button>
              <button
                type="button"
                className="auth-logout-btn"
                onClick={() => {
                  setLogoutError('');
                  logout().catch((error) => setLogoutError(error.message));
                }}
              >
                Log Out
              </button>
            </div>
            {logoutError && <p className="auth-error" role="alert">{logoutError}</p>}
          </div>
        ) : step === 'details' ? (
          <form key="step-details" className="auth-form auth-step-fade" onSubmit={handleSendOtp} noValidate>
            <span className="auth-eyebrow">WHOLESALE BUYER VERIFICATION</span>
            <h3 className="modal-title" id="authModalTitle">
              {staffPortal ? 'Staff sign-in' : 'Sign In to View Product'}
            </h3>
            <p className="modal-desc">
              {staffPortal ? 'Select Staff or Admin to access the inquiry queue.' : 'Choose your account type and verify your phone number.'}
            </p>

            <fieldset className="auth-role-picker" disabled={sending}>
              <legend className="auth-label">Account type</legend>
              {['Guest', 'Staff', 'Vendor', 'Admin'].map((label) => (
                <label key={label}>
                  <input type="radio" name="login-role" value={label.toLowerCase()} checked={role === label.toLowerCase()}
                    onChange={(event) => {
                      setRole(event.target.value);
                      setFieldErrors((previous) => ({ ...previous, phone: '' }));
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>

            <div className="auth-field">
              <label htmlFor="auth-name" className="auth-label">
                Full Name
              </label>
              <input
                ref={nameInputRef}
                id="auth-name"
                type="text"
                className={`auth-input ${fieldErrors.name ? 'auth-input-error' : ''}`}
                placeholder="e.g. Rajesh Sharma"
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
                  <p className="auth-error" role="alert">{fieldErrors.name}</p>
                </div>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="auth-phone" className="auth-label">
                Phone Number
              </label>
              <div className={`auth-phone-wrap ${fieldErrors.phone ? 'auth-input-error' : ''}`}>
                <span className="auth-phone-prefix">+91</span>
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  className="auth-input auth-phone-input"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => {
                    setPhone(normalizePhone(e.target.value));
                    if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  autoComplete="tel-national"
                  maxLength={10}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  required
                />
              </div>
              <div className={`auth-error-wrap ${fieldErrors.phone ? 'is-open' : ''}`}>
                <div className="auth-error-inner">
                  <p className="auth-error" role="alert">{fieldErrors.phone}</p>
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary auth-submit-btn" disabled={sending}>
              {sending ? 'Sending…' : 'Send OTP'}
            </button>

            <p className="auth-privacy-note">
              Your data is 100% safe with us — we never spam or share your details.
            </p>
          </form>
        ) : (
          <form key="step-otp" className="auth-form auth-step-fade" onSubmit={handleVerifyOtp} noValidate>
            <span className="auth-eyebrow">OTP VERIFICATION</span>
            <h3 className="modal-title auth-otp-merged-title" id="authModalTitle">
              {generatedOtp ? 'Enter the 6-digit demo code below' : `Please enter the 6-digit code we sent to ${maskedPhone}`}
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
                Change phone number
              </button>
            </div>

            {otpStatus === 'idle' ? (
              <>
                {generatedOtp && <div className="auth-demo-banner">
                  <span>Demo OTP: <strong>{generatedOtp}</strong></span>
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
                    Auto-fill
                  </button>
                </div>}

                <div className="auth-field">
                  <div
                    className="auth-otp-boxes"
                    role="group"
                    aria-label="6-digit verification code"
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
                      <p className="auth-error" role="alert">{fieldErrors.otp}</p>
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary auth-submit-btn">
                  Verify &amp; Continue
                </button>

                <div className="auth-resend-row">
                  {resendTimer > 0 ? (
                    <span className="auth-resend-wait">Resend OTP in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      className="auth-inline-link"
                      onClick={handleResendOtp}
                    >
                      Resend OTP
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
                  {otpStatus === 'verifying' ? 'Verifying code...' : 'Verified! Opening product...'}
                </p>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
