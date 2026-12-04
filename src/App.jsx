import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';

const features = [
  { icon: '📋', title: 'Tasks', subtitle: 'Complete tasks', page: 'Tasks' },
  { icon: '📝', title: 'Surveys', subtitle: 'Answer surveys', page: 'Surveys' },
  { icon: '🎮', title: 'Games', subtitle: 'Play & earn', page: 'Games' },
  { icon: '🎡', title: 'Spin & Win', subtitle: 'Try your luck', page: 'Spin' },
  { icon: '🎁', title: 'Daily Bonus', subtitle: 'Daily rewards', page: 'Bonus' },
  { icon: '👥', title: 'Refer & Earn', subtitle: 'Invite friends', page: 'Referral' },
  { icon: '💳', title: 'Withdraw', subtitle: 'Cash out rewards', page: 'Withdraw' },
  { icon: '💬', title: 'Live Support', subtitle: 'Contact support', page: 'Support' }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('Home');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
  }

  if (!session) {
    return <Login />;
  }

  return (
    <div className="earn-app">
      <header className="earn-header">
        <div>
          <div className="brand">🪙 SottoEarn</div>
          <small>Welcome back!</small>
        </div>
        <button className="profile-btn" onClick={() => setPage('Profile')}>
          👤
        </button>
      </header>

      <main className="earn-content">
        {page === 'Home' ? (
          <>
            <section className="welcome">
              <h2>Hello, Earner! 👋</h2>
              <p>Start earning rewards today.</p>
            </section>

            <section className="wallet-card">
              <span>Total Balance</span>
              <h1>৳ 0.00</h1>
              <p>0 Coins</p>
              <small>10 Coins = ৳1</small>
              <button onClick={() => setPage('Withdraw')}>
                Withdraw Now →
              </button>
            </section>

            <div className="earning-stats">
              <div>
                <span>Today's Earnings</span>
                <h3>0 Coins</h3>
              </div>
              <div>
                <span>Total Earnings</span>
                <h3>0 Coins</h3>
              </div>
            </div>

            <div className="section-heading">
              <h3>Earn More Coins</h3>
              <span>Explore</span>
            </div>

            <div className="feature-grid">
              {features.map(item => (
                <button
                  className="feature-card"
                  key={item.page}
                  onClick={() => setPage(item.page)}
                >
                  <span className="feature-icon">{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </button>
              ))}
            </div>

            <section className="notice-card">
              <h3>📢 Announcement</h3>
              <p>Welcome to SottoEarn! More earning opportunities are coming soon.</p>
            </section>
          </>
        ) : (
          <section className="page-card">
            <button className="back-btn" onClick={() => setPage('Home')}>
              ← Back to Home
            </button>
            <div className="page-icon">
              {features.find(item => item.page === page)?.icon || '👤'}
            </div>
            <h2>{page}</h2>
            <p>
              {page === 'Tasks' && 'Complete available tasks and earn coins.'}
              {page === 'Surveys' && 'Answer surveys and get rewards.'}
              {page === 'Games' && 'Play games and collect rewards.'}
              {page === 'Spin' && 'Spin the wheel for a chance to win coins.'}
              {page === 'Bonus' && 'Daily bonus rewards will appear here.'}
              {page === 'Referral' && 'Invite friends and earn referral rewards.'}
              {page === 'Withdraw' && 'Withdraw your available balance.'}
              {page === 'Support' && 'Contact our support team for help.'}
              {page === 'Profile' && session.user.email}
            </p>
            <div className="coming-soon">
              <span>🚀</span>
              <strong>Coming Soon</strong>
              <small>This feature is being prepared.</small>
            </div>
            {page === 'Profile' && (
              <button className="logout-btn" onClick={logout}>
                Logout
              </button>
            )}
          </section>
        )}
      </main>

      <nav className="earn-nav">
        <button onClick={() => setPage('Home')}>
          🏠<small>Home</small>
        </button>
        <button onClick={() => setPage('Tasks')}>
          📋<small>Tasks</small>
        </button>
        <button onClick={() => setPage('Games')}>
          🎮<small>Games</small>
        </button>
        <button onClick={() => setPage('Withdraw')}>
          💳<small>Wallet</small>
        </button>
        <button onClick={() => setPage('Profile')}>
          👤<small>Profile</small>
        </button>
      </nav>
    </div>
  );
}

function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);

    if (result.error) {
      setMessage(result.error.message);
    } else if (mode === 'signup' && !result.data.session) {
      setMessage('Check your email to verify your account.');
    }
  }

  async function googleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) setMessage(error.message);
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">🪙</div>
        <h1>SottoEarn</h1>
        <p className="login-subtitle">Earn Coins. Get Rewards.</p>
        <div className="login-tabs">
          <button className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}>Login</button>
          <button className={mode === 'signup' ? 'active' : ''}
            onClick={() => setMode('signup')}>Sign Up</button>
        </div>
        <form onSubmit={submit}>
          <label>Email Address</label>
          <input type="email" value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Enter email" required />
          <label>Password</label>
          <input type="password" value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter password" minLength={6} required />
          <button className="primary-btn" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>
        <div className="or-divider">OR</div>
        <button className="google-btn" onClick={googleLogin}>
          G Continue with Google
        </button>
        {message && <div className="login-message">{message}</div>}
      </div>
    </div>
  );
}
