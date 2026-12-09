import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

const BOTNAMES = ['Pinky', 'Nadya', 'dimtry', 'kika', 'Alva'];
const COLORS = ['#ff5da2', '#ffd23f', '#4ade80', '#38bdf8', '#f87171', '#c084fc'];

function randOrb(w, h) {
  return { x: 20 + Math.random() * (w - 40), y: 20 + Math.random() * (h - 40), c: '#fbbf24', r: 6 + Math.random() * 2 };
}

export default function SnakeGame({ playerName = 'Player', onExit, onScore }) {
  const canvasRef = useRef(null);
  const joyRef = useRef(null);
  const knobRef = useRef(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [leaders, setLeaders] = useState([]);
  const [best, setBest] = useState(() => Number(localStorage.getItem('snake_best') || 0));
  const [started, setStarted] = useState(false);
  const [dims, setDims] = useState(() => (window.innerWidth > window.innerHeight ? { w: 560, h: 360 } : { w: 360, h: 520 }));
  const g = useRef(null);

  useEffect(() => {
    const onResize = () => {
      const land = window.innerWidth > window.innerHeight;
      setDims((d) => {
        const want = land ? { w: 560, h: 360 } : { w: 360, h: 520 };
        return (d.w === want.w && d.h === want.h) ? d : want;
      });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => { window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onResize); };
  }, []);

  function initState() {
    const W = dims.w, H = dims.h;
    const S = { alive: true, angle: 0, boost: false, len: 8, path: [], food: [], bots: [], parts: [], score: 0, frame: 0, started: false };
    for (let i = 0; i < 24; i++) S.food.push(randOrb(W, H));
    for (let i = 0; i < 2; i++) {
      const bx = 40 + Math.random() * (W - 80), by = 40 + Math.random() * (H - 80);
      S.bots.push({ name: BOTNAMES[i], color: COLORS[i], design: i === 0 ? 'spots' : 'stripes', angle: Math.random() * Math.PI * 2, len: 10, path: [{ x: bx, y: by }], score: 100 + Math.floor(Math.random() * 200), dead: 0 });
    }
    S.path.push({ x: W / 2, y: H / 2 });
    return S;
  }

  function die(S) {
    S.alive = false;
    setOver(true);
    const b = Math.max(Number(localStorage.getItem('snake_best') || 0), S.score);
    setBest(b);
    localStorage.setItem('snake_best', String(b));
  }

  useEffect(() => {
    if (dims.w <= dims.h) return;
    const W = dims.w, H = dims.h;
    const cv = canvasRef.current;
    const ctx = cv.getContext('2d');
    const S = initState();
    g.current = S;
    setScore(0); setOver(false); setLeaders([]); setStarted(false);
    const hexes = [];
    for (let x = 0; x < W; x += 42) for (let y = 0; y < H; y += 36) hexes.push({ x: x + (y % 72 ? 21 : 0), y });
    let raf;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    const moveSnake = (path, angle, speed, len) => {
      const h = path[0];
      path.unshift({ x: h.x + Math.cos(angle) * speed, y: h.y + Math.sin(angle) * speed });
      if (path.length > len * 6 + 10) path.length = len * 6 + 10;
      return path[0];
    };

    const drawSnake = (path, len, color, name, angle, design) => {
      const n = Math.min(len, Math.floor(path.length / 6));
      if (n < 2 || !path.length) return;
      const pts = [];
      for (let i = n - 1; i >= 0; i--) pts.push(path[Math.min(i * 6, path.length - 1)]);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 20;
      ctx.beginPath(); pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x + 2, p.y + 4) : ctx.lineTo(p.x + 2, p.y + 4); }); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = 18;
      ctx.beginPath(); pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5;
      ctx.beginPath(); pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y - 4) : ctx.lineTo(p.x, p.y - 4); }); ctx.stroke();
      if (design === 'spots') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let i = 2; i < pts.length - 1; i += 3) {
          const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)];
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
          const side = (i % 2 === 0) ? 4 : -4;
          ctx.beginPath(); ctx.arc(p.x + (-dy / d) * side, p.y + (dx / d) * side, 3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (design === 'stripes') {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4;
        for (let i = 2; i < pts.length - 1; i += 4) {
          const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)];
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
          const nx = (-dy / d) * 9, ny = (dx / d) * 9;
          ctx.beginPath(); ctx.moveTo(p.x - nx, p.y - ny); ctx.lineTo(p.x + nx, p.y + ny); ctx.stroke();
        }
      }
      const h = path[0];
      const a = angle || 0;
      const grad = ctx.createRadialGradient(h.x - 3, h.y - 3, 1, h.x, h.y, 12);
      grad.addColorStop(0, '#fff7cc'); grad.addColorStop(0.4, color); grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(h.x, h.y, 12, 0, Math.PI * 2); ctx.fill();
      const ex = h.x + Math.cos(a) * 5, ey = h.y + Math.sin(a) * 5;
      const px = -Math.sin(a) * 5, py = Math.cos(a) * 5;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + px, ey + py, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex - px, ey - py, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(ex + px + Math.cos(a) * 1.5, ey + py + Math.sin(a) * 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex - px + Math.cos(a) * 1.5, ey - py + Math.sin(a) * 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
      if (name) { ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(name, h.x, h.y - 20); }
    };

    const step = (t) => {
      S.frame++;
      const dt = Math.min(((t - (S.last || t)) / 16.67) || 1, 3);
      S.last = t;
      if (S.alive && S.started) {
        const speed = (S.boost ? 2.6 : 1.4) * dt;
        const head = moveSnake(S.path, S.angle, speed, S.len);
        if (head.x < 10 || head.x > W - 10 || head.y < 10 || head.y > H - 10) { die(S); }
        if (S.boost && S.frame % 30 === 0 && S.score > 0) { S.score -= 1; setScore(S.score); }
        for (let i = S.food.length - 1; i >= 0; i--) {
          if (dist(head, S.food[i]) < 16) { const fx = S.food[i].x, fy = S.food[i].y; S.food.splice(i, 1); S.food.push(randOrb(W, H)); S.score += 10; S.len += 1; setScore(S.score); if (onScore) onScore(S.score); for (let k = 0; k < 8; k++) S.parts.push({ x: fx, y: fy, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 20 }); }
        }
        S.bots.forEach((b) => {
          if (b.dead > 0) { b.dead--; return; }
          const dPlayer = dist(b.path[0], S.path[0]);
if (S.alive && dPlayer < 220) {
  const side = (b.design === 'spots' ? 1 : -1);
  const px = -Math.sin(S.angle), py = Math.cos(S.angle);
  const tx = S.path[0].x + Math.cos(S.angle) * 70 + px * 45 * side;
  const ty = S.path[0].y + Math.sin(S.angle) * 70 + py * 45 * side;
  b.angle = Math.atan2(ty - b.path[0].y, tx - b.path[0].x);
  const ahead = { x: b.path[0].x + Math.cos(b.angle) * 30, y: b.path[0].y + Math.sin(b.angle) * 30 };
  for (let s = 0; s < Math.min(S.len, Math.floor(S.path.length / 6)); s++) {
    if (dist(ahead, S.path[Math.min(s * 6, S.path.length - 1)]) < 18) { b.angle += 0.35 * side; break; }
  }
} else {
  if (S.frame % 50 === 0) b.angle += (Math.random() - 0.5) * 1.2;
  let near = null, nd = 130;
  S.food.forEach((f) => { const d = dist(b.path[0], f); if (d < nd) { nd = d; near = f; } });
  if (near) b.angle = Math.atan2(near.y - b.path[0].y, near.x - b.path[0].x);
}
const bSpeed = (S.alive && dPlayer < 220) ? 1.55 : 1.3;
const bh = moveSnake(b.path, b.angle, bSpeed * dt, b.len);
          if (bh.x < 10 || bh.x > W - 10 || bh.y < 10 || bh.y > H - 10) b.angle += Math.PI / 2;
          for (let i = S.food.length - 1; i >= 0; i--) {
            if (dist(bh, S.food[i]) < 16) { S.food.splice(i, 1); S.food.push(randOrb(W, H)); b.score += 10; b.len += 1; }
          }
          for (let s = 0; s < Math.min(S.len, Math.floor(S.path.length / 6)); s++) {
            if (dist(bh, S.path[Math.min(s * 6, S.path.length - 1)]) < 12) {
              for (let k = 0; k < 6; k++) S.food.push({ x: bh.x + (Math.random() - 0.5) * 40, y: bh.y + (Math.random() - 0.5) * 40, c: '#fbbf24', r: 6 });
              b.dead = 120; b.len = 8; b.score = 50; b.path = [{ x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * (H - 80) }];
              break;
            }
          }
          for (let s = 1; s < Math.min(b.len, Math.floor(b.path.length / 6)); s++) {
            if (dist(head, b.path[Math.min(s * 6, b.path.length - 1)]) < 11) { die(S); break; }
          }
        });
        if (S.frame % 30 === 0) {
          const all = [{ n: playerName, s: S.score }].concat(S.bots.filter((b) => b.dead === 0).map((b) => ({ n: b.name, s: b.score })));
          all.sort((a, b) => b.s - a.s);
          setLeaders(all.slice(0, 5));
        }
      }
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#14b8a6'); bg.addColorStop(1, '#0f766e');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
      hexes.forEach((hx) => { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; const px = hx.x + Math.cos(a) * 20, py = hx.y + Math.sin(a) * 20; k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.closePath(); ctx.stroke(); });
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      S.food.forEach((f) => {
        const pulse = 1 + Math.sin((S.frame + f.x) * 0.08) * 0.15;
        const r = f.r * pulse;
        ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 14;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#b45309'; ctx.font = `bold ${Math.round(r)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', f.x, f.y + 1);
      });
      S.parts = S.parts.filter((p) => p.life > 0);
      S.parts.forEach((p) => { p.x += p.vx; p.y += p.vy; p.life--; ctx.globalAlpha = Math.max(p.life / 20, 0); ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      S.bots.forEach((b) => { if (b.dead === 0) drawSnake(b.path, b.len, b.color, b.name, b.angle, b.design); });
      if (S.alive || S.path.length) drawSnake(S.path, S.len, '#f59e0b', playerName, S.angle);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    const onKey = (e) => {
      const m = { ArrowUp: -Math.PI / 2, ArrowDown: Math.PI / 2, ArrowLeft: Math.PI, ArrowRight: 0 };
      if (m[e.key] !== undefined) { S.angle = m[e.key]; e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); };
  }, [dims]);

  // Coin heartbeat: 1 min = 1 coin (server RPC game_heartbeat)
  useEffect(() => {
    if (!started || over) return;
    const id = setInterval(async () => {
      const S = g.current;
      if (!S || !S.started) return;
      try {
        await supabase.rpc('game_heartbeat', { p_game: 'snake', p_score: Math.floor(S.score) });
      } catch (e) {
        console.error(e);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [started, over]);

  const joySteer = (x, y) => {
  if (!g.current) return;
  if (!g.current.started) { g.current.started = true; setStarted(true); }
  const base = joyRef.current.getBoundingClientRect();
  const cx = base.left + base.width / 2, cy = base.top + base.height / 2;
  let dx = x - cx, dy = y - cy;
  const d = Math.hypot(dx, dy), max = base.width / 2;
  if (d > max) { dx = dx / d * max; dy = dy / d * max; }
  if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
  if (d > 8) g.current.angle = Math.atan2(dy, dx);
};
  const joyEnd = () => { if (knobRef.current) knobRef.current.style.transform = 'translate(0,0)'; };

  const restart = () => { Object.assign(g.current, initState()); setScore(0); setLeaders([]); setOver(false); setStarted(false); };

  return (
    <div className="snake-wrap">
      <div className="snake-top"><span>🏆 {score}</span><span>সেরা: {best}</span><button onClick={onExit}>✕</button></div>
      {dims.w > dims.h ? (
      <div className="snake-board">
        <canvas ref={canvasRef} width={dims.w} height={dims.h} />
        <div className="snake-leaders">{leaders.map((l, i) => (<div key={l.n} className={l.n === playerName ? 'me' : ''}>{i + 1}. {l.n} <b>{l.s}</b></div>))}</div>
      <div className="snake-joy" ref={joyRef} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); joySteer(e.clientX, e.clientY); }} onPointerMove={(e) => { if (e.buttons) joySteer(e.clientX, e.clientY); }} onPointerUp={joyEnd} onPointerCancel={joyEnd} onTouchStart={(e) => { const t = e.touches[0]; joySteer(t.clientX, t.clientY); }} onTouchMove={(e) => { const t = e.touches[0]; joySteer(t.clientX, t.clientY); }} onTouchEnd={joyEnd}><div className="snake-knob" ref={knobRef} /></div>
        <button className="snake-boost" onPointerDown={() => { if (g.current) g.current.boost = true; }} onPointerUp={() => { if (g.current) g.current.boost = false; }} onPointerLeave={() => { if (g.current) g.current.boost = false; }} onTouchStart={() => { if (g.current) g.current.boost = true; }} onTouchEnd={() => { if (g.current) g.current.boost = false; }}>⚡</button>
        {over && (<div className="snake-over"><h3>খেলা শেষ!</h3><p>স্কোর: <b>{score}</b></p><p>সেরা: <b>{best}</b></p><button onClick={restart}>🔄 আবার খেলুন</button><button onClick={onExit}>বের হোন</button></div>)}
        {!over && score === 0 && (<div className="snake-hint">🕹️ জয়স্টিক ঘুরিয়ে সাপ চালান, খাবার খান!</div>)}
        {!over && !started && (<div className="snake-start"><button onClick={() => { if (g.current) g.current.started = true; setStarted(true); }}>▶️ শুরু করুন</button><p>জয়স্টিক ঘুরিয়েও শুরু করতে পারেন</p></div>)}
      </div>
      ) : (
      <div className="snake-rotate">
        <div className="snake-rotate-icon">📱</div>
        <h3>মোবাইল ঘুরিয়ে খেলুন</h3>
        <p>এই গেমটি ল্যান্ডস্কেপ মোডে খেলতে হয়</p>
      </div>
      )}
    </div>
  );
}
