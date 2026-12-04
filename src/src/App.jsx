import React from 'react';

const menuItems = [
  ['🏠', 'হোম', 'Home'],
  ['📋', 'টাস্ক', 'Tasks'],
  ['🎁', 'দৈনিক বোনাস', 'Daily Bonus'],
  ['🎮', 'গেম', 'Games'],
  ['👥', 'রেফার', 'Referral'],
  ['💳', 'ওয়ালেট', 'Wallet'],
  ['📜', 'ইতিহাস', 'History'],
  ['👤', 'প্রোফাইল', 'Profile']
];

export default function App() {
  const [page, setPage] = React.useState('Home');

  return (
    <div className="app">
      <header className="header">
        <div className="logo">🪙 SottoEarn</div>
        <div className="avatar">👤</div>
      </header>

      <main className="content">
        <h2>স্বাগতম SottoEarn-এ! 👋</h2>
        <p>আজই আয় শুরু করুন</p>

        <section className="balance">
          <span>আপনার মোট ব্যালেন্স</span>
          <h1>0.00 ৳</h1>
          <p>0 Coins</p>
          <small>10 Coins = 1 Taka</small>
        </section>

        <div className="stats">
          <div className="stat">
            <span>আজকের আয়</span>
            <h2>0 Coins</h2>
          </div>
          <div className="stat">
            <span>মোট আয়</span>
            <h2>0 Coins</h2>
          </div>
        </div>

        <h3>আয়ের সুযোগ</h3>

        <div className="actions">
          {menuItems.slice(1, 5).map(item => (
            <button
              key={item[2]}
              onClick={() => setPage(item[2])}
            >
              <span>{item[0]}</span>
              {item[1]}
            </button>
          ))}
        </div>

        <section className="notice">
          <h3>📢 নোটিশ</h3>
          <p>SottoEarn-এ আপনাকে স্বাগতম!</p>
          <p>নিয়ম মেনে কাজ করে কয়েন আয় করুন।</p>
        </section>

        <h3>{page === 'Home' ? 'সাম্প্রতিক কার্যক্রম' : page}</h3>
        <p className="empty">এখনো কোনো কার্যক্রম নেই।</p>
      </main>

      <nav className="bottom-nav">
        {menuItems.slice(0, 5).map(item => (
          <button
            key={item[2]}
            onClick={() => setPage(item[2])}
          >
            <span>{item[0]}</span>
            <small>{item[1]}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
