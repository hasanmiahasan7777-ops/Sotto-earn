import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Car Dodge — gari chaliye traffic eriye jan, coin nin
// Portrait game. Tap left/right = lane change, drag = gari soran, Arrow keys o chole.
const W = 360, H = 640, SCALE = 2; // 2x resolution — phone e sharp dekhabe
const ROAD_X = 36, ROAD_W = W - 72; // road area
const LANES = [ROAD_X + ROAD_W / 6, ROAD_X + ROAD_W / 2, ROAD_X + (ROAD_W * 5) / 6];
const CAR_W = 44, CAR_H = 76;
const COLORS = ['#facc15', '#3b82f6', '#f8fafc', '#22c55e', '#a855f7', '#f97316'];

export default function CarDodge({ onExit, onScore }) {
  const canvasRef = useRef(null);
  const g = useRef(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('cardodge-best') || 0));
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);

  function initState() {
    return {
      car: { lane: 1, x: LANES[1], targetX: LANES[1] },
      traffic: [], coins: [], parts: [], floats: [],
      trees: [{ x: 14, y: 60 }, { x: W - 14, y: 180 }, { x: 14, y: 320 }, { x: W - 14, y: 460 }, { x: 14, y: 560 }],
      roadY: 0, score: 0, started: true, over: false,
      frame: 0, spawnT: 0, coinT: 90, dist: 0,
    };
  }

  function startGame() {
    g.current = initState();
    setScore(0); setOver(false); setStarted(true);
  }

  function speedFor(S) { return Math.min(9, 3.2 + S.dist * 0.0012); }

  function moveLane(dir) {
    const S = g.current;
    if (!S || !S.started || S.over) return;
    const lane = Math.max(0, Math.min(2, S.car.lane + dir));
    S.car.lane = lane;
    S.car.targetX = LANES[lane];
  }

  function die(S) {
    if (S.over) return;
    S.over = true;
    setOver(true);
    const cx = S.car.x, cy = H - 110;
    for (let k = 0; k < 16; k++) S.parts.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.5) * 7, life: 30, color: ['#ef4444', '#f97316', '#facc15'][k % 3] });
    const b = Math.max(Number(localStorage.getItem('cardodge-best') || 0), S.score);
    localStorage.setItem('cardodge-best', String(b));
    setBest(b);
  }

  function addScore(S, n, x, y) {
    S.score += n;
    setScore(S.score);
    if (onScore) onScore(S.score);
    if (x !== undefined) S.floats.push({ x, y, text: '+' + n, life: 40 });
  }

  // ---- draw loop ----
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); // 2x sharp
    let raf;

    const drawCar = (x, y, color, isPlayer) => {
      ctx.save();
      ctx.translate(x, y);
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.roundRect(-CAR_W / 2 + 3, -CAR_H / 2 + 5, CAR_W, CAR_H, 10); ctx.fill();
      // wheels
      ctx.fillStyle = '#111827';
      ctx.fillRect(-CAR_W / 2 - 4, -CAR_H / 2 + 8, 8, 18);
      ctx.fillRect(CAR_W / 2 - 4, -CAR_H / 2 + 8, 8, 18);
      ctx.fillRect(-CAR_W / 2 - 4, CAR_H / 2 - 26, 8, 18);
      ctx.fillRect(CAR_W / 2 - 4, CAR_H / 2 - 26, 8, 18);
      // body
      const grad = ctx.createLinearGradient(-CAR_W / 2, 0, CAR_W / 2, 0);
      grad.addColorStop(0, color); grad.addColorStop(0.5, '#ffffff33'); grad.addColorStop(1, color);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(-CAR_W / 2, -CAR_H / 2, CAR_W, CAR_H, 10); ctx.fill();
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(-CAR_W / 2, -CAR_H / 2, CAR_W, CAR_H, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
      // windshield + rear window
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.roundRect(-CAR_W / 2 + 6, -CAR_H / 2 + 14, CAR_W - 12, 16, 4); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-CAR_W / 2 + 6, CAR_H / 2 - 30, CAR_W - 12, 12, 4); ctx.fill();
      // roof
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.roundRect(-CAR_W / 2 + 6, -CAR_H / 2 + 34, CAR_W - 12, 18, 4); ctx.fill();
      // headlights / taillights
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(-CAR_W / 2 + 4, -CAR_H / 2 + 1, 10, 4);
      ctx.fillRect(CAR_W / 2 - 14, -CAR_H / 2 + 1, 10, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-CAR_W / 2 + 4, CAR_H / 2 - 5, 10, 4);
      ctx.fillRect(CAR_W / 2 - 14, CAR_H / 2 - 5, 10, 4);
      if (isPlayer) {
        // spoiler
        ctx.fillStyle = '#111827';
        ctx.fillRect(-CAR_W / 2 + 2, CAR_H / 2 - 10, CAR_W - 4, 5);
      }
      ctx.restore();
    };

    const tick = () => {
      const S = g.current;
      raf = requestAnimationFrame(tick);
      // grass background
      const grass = ctx.createLinearGradient(0, 0, 0, H);
      grass.addColorStop(0, '#4ade80'); grass.addColorStop(1, '#16a34a');
      ctx.fillStyle = grass; ctx.fillRect(0, 0, W, H);
      if (!S) return;
      S.frame++;
      const sp = S.started && !S.over ? speedFor(S) : 0;
      // road
      ctx.fillStyle = '#334155'; ctx.fillRect(ROAD_X, 0, ROAD_W, H);
      ctx.fillStyle = '#475569'; ctx.fillRect(ROAD_X, 0, 6, H); ctx.fillRect(ROAD_X + ROAD_W - 6, 0, 6, H);
      // lane dashes (scrolling)
      S.roadY = (S.roadY + sp) % 48;
      ctx.fillStyle = '#facc15';
      for (const lx of [ROAD_X + ROAD_W / 3, ROAD_X + (ROAD_W * 2) / 3]) {
        for (let y = -48 + S.roadY; y < H; y += 48) ctx.fillRect(lx - 2, y, 4, 26);
      }
      // trees on the sides (scrolling)
      for (const t of S.trees) {
        if (S.started && !S.over) { t.y += sp * 0.9; if (t.y > H + 30) { t.y = -30; t.x = Math.random() < 0.5 ? 14 : W - 14; } }
        ctx.fillStyle = '#166534';
        ctx.beginPath(); ctx.arc(t.x, t.y, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(t.x - 3, t.y - 3, 9, 0, Math.PI * 2); ctx.fill();
      }

      if (S.started && !S.over) {
        // distance score
        S.dist += sp;
        if (S.frame % 30 === 0) addScore(S, 1);
        // car moves smoothly toward target lane
        const c = S.car;
        c.x += (c.targetX - c.x) * 0.25;
        // spawn traffic: never block all 3 lanes in one wave
        S.spawnT -= sp;
        if (S.spawnT <= 0) {
          S.spawnT = Math.max(150, 300 - S.dist * 0.04) + Math.random() * 120;
          const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
          const n = Math.random() < 0.65 ? 1 : 2;
          for (let i = 0; i < n; i++) {
            const lane = lanes[i];
            const y = -CAR_H - Math.random() * 40;
            // avoid overlapping a car already near the top in this lane
            if (S.traffic.some((t) => t.lane === lane && t.y < 140)) continue;
            S.traffic.push({ lane, x: LANES[lane], y, color: COLORS[Math.floor(Math.random() * COLORS.length)], speed: 0.55 + Math.random() * 0.5 });
          }
        }
        // spawn coins
        S.coinT -= sp;
        if (S.coinT <= 0) {
          S.coinT = 220 + Math.random() * 200;
          const lane = Math.floor(Math.random() * 3);
          S.coins.push({ x: LANES[lane], y: -20 });
        }
        const carY = H - 110;
        // move traffic
        for (const t of S.traffic) t.y += sp * t.speed;
        S.traffic = S.traffic.filter((t) => t.y < H + 100);
        // move coins
        for (const cn of S.coins) cn.y += sp;
        S.coins = S.coins.filter((cn) => cn.y < H + 30);
        // traffic collision
        for (const t of S.traffic) {
          if (Math.abs(t.x - c.x) < CAR_W - 8 && Math.abs(t.y - carY) < CAR_H - 12) die(S);
        }
        // coin collect
        for (const cn of S.coins) {
          if (!cn.taken && Math.abs(cn.x - c.x) < 34 && Math.abs(cn.y - carY) < 48) {
            cn.taken = true;
            addScore(S, 5, cn.x, cn.y - 12);
            for (let k = 0; k < 8; k++) S.parts.push({ x: cn.x, y: cn.y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 20, color: '#fbbf24' });
          }
        }
        S.coins = S.coins.filter((cn) => !cn.taken);
      } else if (!S.started) {
        // idle: demo traffic rolls
        for (const t of S.traffic) t.y += 2;
      }
      // draw coins
      for (const cn of S.coins) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(cn.x, cn.y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff7ed';
        ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', cn.x, cn.y + 0.5);
      }
      // draw traffic
      for (const t of S.traffic) drawCar(t.x, t.y, t.color, false);
      // draw player car
      if (S.started || !S.started) drawCar(S.car.x, H - 110, '#dc2626', true);
      // big score
      if (S.started) {
        ctx.font = '800 40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.strokeText(String(S.score), W / 2, 20);
        ctx.fillStyle = '#fff';
        ctx.fillText(String(S.score), W / 2, 20);
      }
      // particles
      for (const pt of S.parts) {
        pt.x += pt.vx; pt.y += pt.vy; pt.life--;
        ctx.globalAlpha = Math.max(0, pt.life / 30);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      S.parts = S.parts.filter((pt) => pt.life > 0);
      // floating texts
      ctx.font = '800 20px sans-serif'; ctx.textAlign = 'center';
      for (const f of S.floats) {
        f.y -= 1.2; f.life--;
        ctx.globalAlpha = Math.max(0, f.life / 40);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(f.text, f.x, f.y);
        ctx.globalAlpha = 1;
      }
      S.floats = S.floats.filter((f) => f.life > 0);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Coin heartbeat: 1 min = 1 coin (server RPC game_heartbeat)
  useEffect(() => {
    if (!started || over) return;
    const id = setInterval(async () => {
      const S = g.current;
      if (!S || !S.started) return;
      try {
        await supabase.rpc('game_heartbeat', { p_game: 'cardodge', p_score: Math.floor(S.score) });
      } catch (e) {
        console.error(e);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [started, over]);

  // Keyboard: arrows = lane change
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveLane(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveLane(1); }
      if ((e.key === ' ' || e.key === 'ArrowUp') && !g.current) { e.preventDefault(); startGame(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Tap left/right = lane change; drag = car follows finger
  const onPointer = (e) => {
    const S = g.current;
    if (!S || !S.started || S.over) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    if (x < W / 2) moveLane(-1);
    else moveLane(1);
  };

  return (
    <div className="snake-wrap" style={{ background: 'linear-gradient(160deg,#14532d,#166534 55%,#052e16)', border: '2px solid rgba(253,230,138,0.7)' }}>
      <div className="snake-top" style={{ background: 'linear-gradient(90deg,#7f1d1d,#b91c1c)', border: '2px solid #fbbf24' }}>
        <span>🏆 {score}</span>
        <span>সেরা: {best}</span>
        <button onClick={onExit}>✕</button>
      </div>
      <div className="snake-board">
        <canvas ref={canvasRef} width={W * SCALE} height={H * SCALE} style={{ width: '100%', height: 'auto' }} onPointerDown={onPointer} />
        {!started && (
          <div className="snake-start" style={{ background: 'transparent' }}>
            <h3 style={{ color: '#fff', fontSize: 30, margin: 0, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>🏎️ Car Dodge</h3>
            <p>বাম/ডান ট্যাপ করে লেন বদলান — গাড়ি এড়িয়ে কয়েন নিন!</p>
            <button onClick={startGame}>▶️ খেলুন</button>
          </div>
        )}
        {over && (
          <div className="snake-over" style={{ background: 'linear-gradient(160deg, rgba(127,29,29,0.92), rgba(0,0,0,0.8))' }}>
            <h3>খেলা শেষ!</h3>
            <p>স্কোর: <b>{score}</b></p>
            <p>সেরা: <b>{best}</b></p>
            <button onClick={startGame}>🔄 আবার খেলুন</button>
            <button onClick={onExit}>বের হোন</button>
          </div>
        )}
      </div>
      <p style={{ color: '#fff', fontSize: 13, textAlign: 'center', margin: '8px 0 0' }}>👆 বাম/ডান ট্যাপ = লেন বদল • কয়েন নিলে +৫</p>
      <p style={{ color: '#fde68a', fontSize: 12, textAlign: 'center', margin: '4px 0 0' }}>🪙 ১ মিনিট গেম খেললে ১ কয়েন</p>
    </div>
  );
}
