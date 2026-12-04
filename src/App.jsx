import React, { useState } from 'react';
import { supabase } from './supabase.js';

export default function App() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('email');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function sendOTP(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: mode === 'signup'
      }
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
    } else {
      setStep('otp');
      setMessage('আপনার ইমেইলে ৬ সংখ্যার OTP পাঠানো হয়েছে।');
    }
  }

  async function verifyOTP(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'email'
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Login সফল হয়েছে!');
    }
  }

  async function googleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) setMessage(error.message);
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">🪙</div>
        <h1>SottoEarn</h1>
        <p className="login-subtitle">
          কাজ করুন, কয়েন আয় করুন, টাকা তুলুন!
        </p>

        {step === 'email' ? (
          <>
            <div className="login-tabs">
              <button
                className={mode === 'login' ? 'active' : ''}
                onClick={() => {
                  setMode('login');
                  setMessage('');
                }}
              >
                Login
              </button>
              <button
                className={mode === 'signup' ? 'active' : ''}
                onClick={() => {
                  setMode('signup');
                  setMessage('');
                }}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={sendOTP}>
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />

              <button className="primary-btn" disabled={loading}>
                {loading ? 'Please wait...' : 'Send OTP'}
              </button>
            </form>

            <div className="or-divider">OR</div>

            <button className="google-btn" onClick={googleLogin}>
              <span>G</span> Continue with Google
            </button>
          </>
        ) : (
          <form onSubmit={verifyOTP}>
            <h2>Email Verification</h2>
            <p>আপনার ইমেইলে পাঠানো OTP লিখুন।</p>

            <input
              type="text"
              placeholder="6-digit OTP"
              value={otp}
              onChange={e =>
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              maxLength={6}
              required
            />

            <button className="primary-btn" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>

            <button
              type="button"
              className="back-btn"
              onClick={() => {
                setStep('email');
                setOtp('');
                setMessage('');
              }}
            >
              Change Email
            </button>
          </form>
        )}

        {message && <div className="login-message">{message}</div>}

        <p className="login-footer">
          By continuing, you agree to our Terms & Privacy Policy.
        </p>
      </div>
    </div>
  );
}
