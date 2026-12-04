import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';

export default function App() {
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    let result;

    if (mode === 'signup') {
      result = await supabase.auth.signUp({
        email,
        password
      });
    } else {
      result = await supabase.auth.signInWithPassword({
        email,
        password
      });
    }

    setLoading(false);

    if (result.error) {
      setMessage(result.error.message);
    } else if (mode === 'signup' && !result.data.session) {
      setMessage('আপনার ইমেইল চেক করুন এবং verification সম্পন্ন করুন।');
    } else {
      setMessage('সফল হয়েছে!');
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

  async function forgotPassword() {
    if (!email) {
      setMessage('আগে আপনার Email লিখুন।');
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });

    setMessage(error
      ? error.message
      : 'Password reset link আপনার ইমেইলে পাঠানো হয়েছে।'
    );
  }

  async function logout() {
    await supabase.auth.signOut();
  }

  if (session) {
    return (
      <div className="dashboard">
        <div className="dashboard-card">
          <h1>🪙 SottoEarn</h1>
          <h2>স্বাগতম!</h2>
          <p>{session.user.email}</p>
          <h3>আপনার ব্যালেন্স</h3>
          <h1>৳ 0.00</h1>
          <p>0 Coins</p>
          <button onClick={logout}>Logout</button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">🪙</div>
        <h1>SottoEarn</h1>
        <p className="login-subtitle">
          Earn Coins. Get Rewards.
        </p>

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

        <form onSubmit={handleAuth}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password (minimum 6 characters)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={6}
            required
          />

          {mode === 'login' && (
            <button
              type="button"
              className="forgot-btn"
              onClick={forgotPassword}
            >
              Forgot Password?
            </button>
          )}

          <button className="primary-btn" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login'
                : 'Create Account'}
          </button>
        </form>

        <div className="or-divider">OR</div>

        <button className="google-btn" onClick={googleLogin}>
          <b>G</b> Continue with Google
        </button>

        {message && (
          <div className="login-message">{message}</div>
        )}

        <p className="login-footer">
          Secure Login • SottoEarn
        </p>
      </div>
    </div>
  );
}
