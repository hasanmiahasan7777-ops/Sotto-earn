import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';

const menuItems = [
  { icon: '🏠', title: 'হোম', page: 'Home' },
  { icon: '📋', title: 'টাস্ক', page: 'Tasks' },
  { icon: '📝', title: 'সার্ভে', page: 'Surveys' },
  { icon: '🎮', title: 'গেমস', page: 'Games' },
  { icon: '🎡', title: 'স্পিন ও জিতুন', page: 'Spin' },
  { icon: '🎁', title: 'দৈনিক বোনাস', page: 'Bonus' },
  { icon: '👥', title: 'রেফার ও আয় করুন', page: 'Referral' },
  { icon: '💳', title: 'ওয়ালেট / উত্তোলন', page: 'Withdraw' },
  { icon: '👤', title: 'প্রোফাইল', page: 'Profile' },
  { icon: '💬', title: 'লাইভ সাপোর্ট', page: 'Support' }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('Home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setChecking(false);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setPage('Home');
    setMenuOpen(false);
  }

  if (checking) {
    return <div className="login-page">SottoEarn লোড হচ্ছে...</div>;
  }

  if (!session) return <Login />;

  const currentItem = menuItems.find(item => item.page === page);

  return (
    <div className="earn-app">
      <header className="earn-header">
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="মেনু খুলুন"
        >
          ☰
        </button>

        <div>
          <div className="brand">🪙 SottoEarn</div>
          <small>আবার স্বাগতম!</small>
        </div>

        <button className="profile-btn" onClick={() => setPage('Profile')}>
          👤
        </button>
      </header>

      {menuOpen && (
        <div className="menu-overlay" onClick={() => setMenuOpen(false)}>
          <aside className="side-menu" onClick={e => e.stopPropagation()}>
            <div className="menu-heading">
              <strong>🪙 SottoEarn</strong>
              <button onClick={() => setMenuOpen(false)}>✕</button>
            </div>

            <div className="menu-user">
              <div className="menu-avatar">👤</div>
              <div>
                <strong>আমার অ্যাকাউন্ট</strong>
                <small>{session.user.email}</small>
              </div>
            </div>

            <nav className="menu-list">
              {menuItems.map(item => (
                <button
                  key={item.page}
                  className={page === item.page ? 'selected' : ''}
                  onClick={() => {
                    setPage(item.page);
                    setMenuOpen(false);
                  }}
                >
                  <span>{item.icon}</span>
                  {item.title}
                  <span className="menu-arrow">›</span>
                </button>
              ))}
            </nav>

            <button className="menu-logout" onClick={logout}>
              🚪 লগআউট
            </button>
          </aside>
        </div>
      )}

      <main className="earn-content">
        {page === 'Home' ? (
          <>
            <section className="welcome">
              <h2>হ্যালো, আর্নার! 👋</h2>
              <p>আজই পুরস্কার আয় শুরু করুন।</p>
            </section>

            <section className="wallet-card">
              <span>মোট ব্যালেন্স</span>
              <h1>৳ ০.০০</h1>
              <p>০ কয়েন</p>
              <small>১০ কয়েন = ৳১</small>
              <button onClick={() => setPage('Withdraw')}>
                এখন উত্তোলন করুন →
              </button>
            </section>

            <div className="earning-stats">
              <div>
                <span>আজকের আয়</span>
                <h3>০ কয়েন</h3>
              </div>
              <div>
                <span>মোট আয়</span>
                <h3>০ কয়েন</h3>
              </div>
            </div>

            <div className="section-heading">
              <h3>আরও কয়েন আয় করুন</h3>
              <span>দেখুন</span>
            </div>

            <div className="feature-grid">
              {menuItems.slice(1, 8).map(item => (
                <button
                  className="feature-card"
                  key={item.page}
                  onClick={() => setPage(item.page)}
                >
                  <span className="feature-icon">{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>এখন দেখুন</small>
                </button>
              ))}
            </div>

            <section className="notice-card">
              <h3>📢 ঘোষণা</h3>
              <p>SottoEarn-এ স্বাগতম! আরও আয়ের সুযোগ শীঘ্রই আসছে।</p>
            </section>
          </>
        ) : (
          <section className="page-card">
            <button className="back-btn" onClick={() => setPage('Home')}>
              ← হোমে ফিরুন
            </button>
            <div className="page-icon">{currentItem?.icon || '👤'}</div>
            <h2>{currentItem?.title || page}</h2>
            <p>
              {page === 'Tasks' && 'টাস্ক সম্পূর্ণ করুন এবং কয়েন আয় করুন।'}
              {page === 'Surveys' && 'সার্ভের উত্তর দিন এবং পুরস্কার পান।'}
              {page === 'Games' && 'গেম খেলুন এবং পুরস্কার সংগ্রহ করুন।'}
              {page === 'Spin' && 'চাকা ঘুরিয়ে কয়েন জেতার সুযোগ নিন।'}
              {page === 'Bonus' && 'দৈনিক বোনাস পুরস্কার এখানে দেখা যাবে।'}
              {page === 'Referral' && 'বন্ধুদের আমন্ত্রণ জানান এবং রেফারেল পুরস্কার আয় করুন।'}
              {page === 'Withdraw' && 'আপনার উপলব্ধ ব্যালেন্স উত্তোলন করুন।'}
              {page === 'Support' && 'সাহায্যের জন্য আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন।'}
              {page === 'Profile' && session.user.email}
            </p>

            {page === 'Tasks' && (
            <div>
  <h2>টাকা আয় করুন - টাস্ক</h2>
  <p>টাস্ক সম্পূর্ণ করুন এবং কয়েন আয় করুন!</p>

  <div className="task-list">

    <div className="task-item">
      <div>
        <h3>📺 ভিডিও বিজ্ঞাপন দেখুন</h3>
        <p>বিজ্ঞাপন দেখুন এবং পুরস্কার আয় করুন।</p>
        <strong>+১০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

    <div className="task-item">
      <div>
        <h3>📱 অ্যাপ ইনস্টল</h3>
        <p>অ্যাপ ইনস্টল করুন এবং প্রয়োজনীয় টাস্ক সম্পূর্ণ করুন।</p>
        <strong>+৫০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

    <div className="task-item">
      <div>
        <h3>📝 সার্ভে সম্পূর্ণ করুন</h3>
        <p>সার্ভের উত্তর দিন এবং কয়েন আয় করুন।</p>
        <strong>+৩০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

    <div className="task-item">
      <div>
        <h3>🎯 দৈনিক চ্যালেঞ্জ</h3>
        <p>দৈনিক চ্যালেঞ্জ সম্পূর্ণ করুন।</p>
        <strong>+২০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

  </div>
   </div>
            )} {page === 'Games' && (
  <div className="games-lobby">
    <div className="games-banner">
      <span>🏆 PREMIUM GAME ZONE</span>
      <h2>Play & Win!</h2>
      <p>খেলুন, স্কোর করুন এবং পুরস্কার জিতুন।</p>
      <div className="games-banner-icon">🎮</div>
    </div>

    <div className="games-heading">
      <h3>🎮 All Games</h3>
      <span>১৫টি গেম</span>
    </div>

    <div className="games-grid">
      {[
        ['🎡', 'Lucky Spin', 'চাকা ঘুরিয়ে জিতুন', '3D'],
        ['🔢', 'Number Guess', 'সঠিক সংখ্যা অনুমান করুন', 'PUZZLE'],
        ['🧠', 'Memory Match', 'মিলিয়ে ফেলুন একই ছবি', 'BRAIN'],
        ['👆', 'Tap Challenge', 'দ্রুত ট্যাপ করুন', 'ACTION'],
        ['🏆', 'Quiz Challenge', 'প্রশ্নের উত্তর দিন', 'QUIZ'],
        ['🎲', 'Dice Roll', 'পাশা ছুড়ে খেলুন', 'ARCADE'],
        ['🃏', 'Card Matching', 'কার্ড মিলিয়ে ফেলুন', 'CARD'],
        ['🧮', 'Math Challenge', 'গণিত সমাধান করুন', 'BRAIN'],
        ['🐍', 'Snake Game', 'সাপকে বড় করুন', 'ARCADE'],
        ['🧱', 'Block Puzzle', 'ব্লক সাজিয়ে স্কোর করুন', 'PUZZLE'],
        ['🎯', 'Target Shooting', 'লক্ষ্যভেদ করুন', 'ACTION'],
        ['🏃', 'Runner Game', 'দৌড়ে বাধা পার হন', 'RUN'],
        ['🔤', 'Word Puzzle', 'শব্দ খুঁজে বের করুন', 'WORD'],
        ['🧩', 'Sudoku', 'ধাঁধা সমাধান করুন', 'PUZZLE'],
        ['🚀', 'Daily Challenge', 'প্রতিদিন নতুন চ্যালেঞ্জ', 'SPECIAL']
      ].map((game, index) => (
        <div className={`game-card game-color-${index % 5}`} key={game[1]}>
          <div className="game-tag">{game[3]}</div>
          <div className="game-3d-icon">{game[0]}</div>
          <h3>{game[1]}</h3>
          <p>{game[2]}</p>
          <button disabled className="game-play-btn">
            শীঘ্রই খেলুন
          </button>
        </div>
      ))}
    </div>

    <div className="game-footer">
      <span>⭐</span>
      <strong>More Games Coming Soon!</strong>
      <p>নতুন নতুন গেম যোগ করা হবে।</p>
    </div>
  </div>
)}
 {page === 'Spin' && <LuckySpin />}<div className="coming-soon">
              <span>🚀</span>
              <strong>শীঘ্রই আসছে</strong>
              <small>এই ফিচারটি প্রস্তুত করা হচ্ছে।</small>
            </div>

            {page === 'Profile' && (
              <button className="logout-btn" onClick={logout}>
                লগআউট
              </button>
            )}
          </section>
        )}
      </main>

      <nav className="earn-nav">
        <button onClick={() => setPage('Home')}>🏠<small>হোম</small></button>
        <button onClick={() => setPage('Tasks')}>📋<small>টাস্ক</small></button>
        <button onClick={() => setPage('Games')}>🎮<small>গেমস</small></button>
        <button onClick={() => setPage('Withdraw')}>💳<small>ওয়ালেট</small></button>
        <button onClick={() => setPage('Profile')}>👤<small>প্রোফাইল</small></button>
      </nav>
    </div>
  );
}

function LuckySpin() {
  const rewards = [5, 10, 20, 5, 50, 10, 25, 0];

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [plays, setPlays] = useState(0);

  function spin() {
    if (spinning || plays >= 3) return;

    const index = Math.floor(Math.random() * 8);
    const target = 360 - (index * 45 + 22.5);
    const current = rotation % 360;
    const extra = ((target - current) % 360 + 360) % 360;

    setSpinning(true);
    setResult(null);
    setPlays(p => p + 1);
    setRotation(r => r + 1800 + extra);

    setTimeout(() => {
      setResult(rewards[index]);
      setSpinning(false);
    }, 5200);
  }

  return (
    <div className="lucky-spin">
      <div className="spin-intro">
        <h2>🎡 Lucky Spin</h2>
        <p>চাকা ঘুরিয়ে আপনার ভাগ্য পরীক্ষা করুন!</p>
      </div>

      <div className="spin-wheel-area">
        <div className="spin-pointer">▼</div>

        <div
          className="spin-wheel"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          {rewards.map((reward, i) => (
            <div
              key={i}
              className="spin-wheel-label"
              style={{
                transform: `rotate(${i * 45 + 22.5}deg) translateY(-83px)`
              }}
            >
              {reward}
            </div>
          ))}
          <div className="spin-center">🪙</div>
        </div>
      </div>

      <p>আজকের Demo Spin: {plays}/3</p>

      <button
        className="spin-action"
        onClick={spin}
        disabled={spinning || plays >= 3}
      >
        {spinning ? 'ঘুরছে...' : plays >= 3 ? 'আজকের Spin শেষ' : '🎡 SPIN NOW'}
      </button>

      {result !== null && (
        <div className="spin-result">
          <h2>🎉 অভিনন্দন!</h2>
          <h1>{result} Coins</h1>
          <p>এটি Demo Reward। Wallet-এ যোগ হয়নি।</p>
        </div>
      )}
    </div>
  );
} function Login() {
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
      setMessage('আপনার অ্যাকাউন্ট যাচাই করতে ইমেইল চেক করুন।');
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
        <p className="login-subtitle">কয়েন আয় করুন। পুরস্কার পান।</p>

        <div className="login-tabs">
          <button className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}>লগইন</button>
          <button className={mode === 'signup' ? 'active' : ''}
            onClick={() => setMode('signup')}>সাইন আপ</button>
        </div>

        <form onSubmit={submit}>
          <label>ইমেইল ঠিকানা</label>
          <input type="email" value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="ইমেইল লিখুন" required />
          <label>পাসওয়ার্ড</label>
          <input type="password" value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="পাসওয়ার্ড লিখুন" minLength={6} required />
          <button className="primary-btn" disabled={loading}>
            {loading ? 'অনুগ্রহ করে অপেক্ষা করুন...' : mode === 'login' ? 'লগইন' : 'অ্যাকাউন্ট তৈরি করুন'}
          </button>
        </form>

        <div className="or-divider">অথবা</div>
        <button className="google-btn" onClick={googleLogin}>
          G Google দিয়ে চালিয়ে যান
        </button>
        {message && <div className="login-message">{message}</div>}
      </div>
    </div>
  );
}
