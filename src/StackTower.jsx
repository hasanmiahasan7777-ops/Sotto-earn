import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Stack Tower — HIGH QUALITY: 2x sharp, preview-er moto rainbow gloss block + akash
// Tap / Space = block bosano. Thik bosle Perfect + combo, vul bosle block kete jabe.
const W = 360, H = 640, SCALE = 2; // 2x resolution — phone e sharp dekhabe
const BH = 28; // block height
const BASE_Y = H - 96; // tower base (screen y)
const START_W = 200;

export default function StackTower({ onExit, onScore }) {
  const canvasRef = useRef(null);
  const g = useRef(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('stack-best') || 0));
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);

  function hueFor(level) { return (level * 14) % 360; }

  function initState() {
    return {
      tower: [{ x: (W - START_W) / 2, w: START_W, level: 0 }],
      moving: null,
      falling: [], parts: [], floats: [],
      clouds: [
        { x: 50, y: 90, s: 1 }, { x: 260, y: 150, s: 0.75 }, { x: 120, y: 220, s: 0.6 },
        { x: 300, y: 280, s: 0.85 }, { x: 40, y: 340, s: 0.7 },
      ],
      cam: 0, score: 0, combo: 0, started: true, over: false,
      frame: 0, dir: 1,
    };
  }

  function nextMoving(S) {
    const top = S.tower[S.tower.length - 1];
    const level = S.tower.length;
    const speed = Math.min(7, 2.4 + level * 0.09);
    S.dir = S.dir === 1 ? -1 : 1;
    const fromLeft = S.dir === 1;
    S.moving = {
      x: fromLeft ? -top.w : W,
      w: top.w,
      dir: S.dir,
      speed,
      hue: hueFor(level),
      level,
    };
  }

  function startGame() {
    const S = initState();
    g.current = S;
    nextMoving(S);
    setScore(0); setOver(false); setStarted(true);
  }

  function drop() {
    const S = g.current;
    if (!S || !S.started || S.over || !S.moving) return;
    const m = S.moving;
    const top = S.tower[S.tower.length - 1];
    const left = Math.max(m.x, top.x);
    const right = Math.min(m.x + m.w, top.x + top.w);
    const overlap = right - left;
    if (overlap <= 0) {
      // puropuri miss — block pore jabe, game over
      S.falling.push({ x: m.x, y: topY(S), w: m.w, hue: m.hue, vy: 1, rot: 0, vr: (Math.random() - 0.5) * 0.12, alpha: 1 });
      S.moving = null;
      die(S);
      return;
    }
    const offset = m.x - top.x;
    if (Math.abs(offset) <= 6) {
      // PERFECT!
      S.combo++;
      S.tower.push({ x: top.x, w: top.w, level: S.tower.length });
      addScore(S, 2, W / 2, topY(S) - 40, 'Perfect! ×' + S.combo + '  +2');
      for (let k = 0; k < 12; k++) S.parts.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: topY(S) - 10, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 4 - 1, life: 28, color: '#fbbf24' });
    } else {
      // kete jawa ongsho pore jabe
      S.combo = 0;
      if (offset > 0) {
        S.falling.push({ x: right, y: topY(S), w: m.x + m.w - right, hue: m.hue, vy: 1, rot: 0, vr: 0.08, alpha: 1 });
      } else {
        S.falling.push({ x: m.x, y: topY(S), w: left - m.x, hue: m.hue, vy: 1, rot: 0, vr: -0.08, alpha: 1 });
      }
      S.tower.push({ x: left, w: overlap, level: S.tower.length });
      addScore(S, 1);
    }
    S.moving = null;
    nextMoving(S);
  }

  function topY(S) {
    return BASE_Y - (S.tower.length - 1) * BH + S.cam;
  }

  function die(S) {
    if (S.over) return;
    S.over = true;
    setOver(true);
    const b = Math.max(Number(localStorage.getItem('stack-best') || 0), S.score);
    localStorage.setItem('stack-best', String(b));
    setBest(b);
  }

  function addScore(S, n, x, y, text) {
    S.score += n;
    setScore(S.score);
    if (onScore) onScore(S.score);
    if (x !== undefined) S.floats.push({ x, y, text: text || ('+' + n), life: 50 });
  }

  // ---- draw loop ----
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); // 2x sharp
    let raf;

    const drawBlock = (x, y, w, hue, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      // shadow under block
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.roundRect(x + 2, y + 3, w, BH, 7); ctx.fill();
      // body gradient (light top → rich → dark bottom)
      const grad = ctx.createLinearGradient(0, y, 0, y + BH);
      grad.addColorStop(0, `hsl(${hue}, 95%, 72%)`);
      grad.addColorStop(0.45, `hsl(${hue}, 90%, 58%)`);
      grad.addColorStop(1, `hsl(${hue}, 85%, 46%)`);
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(x, y, w, BH, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
      // gloss on top
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.roundRect(x + 3, y + 2, w - 6, 8, 5); ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      const S = g.current;
      raf = requestAnimationFrame(tick);
      // sky (preview-er moto: blue → pink → gold)
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#60a5fa'); sky.addColorStop(0.45, '#c4b5fd'); sky.addColorStop(0.75, '#f9a8d4'); sky.addColorStop(1, '#fde68a');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      if (!S) return;
      S.frame++;
      // clouds drift
      for (const c of S.clouds) {
        c.x += 0.15 * c.s; if (c.x > W + 60) { c.x = -60; c.y = 50 + Math.random() * 320; }
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 30 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + 22 * c.s, c.y + 4, 19 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x - 22 * c.s, c.y + 4, 17 * c.s, 10 * c.s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // camera follows tower top
      const camTarget = Math.max(0, (S.tower.length - 9) * BH);
      S.cam += (camTarget - S.cam) * 0.08;
      // soft shadow under tower base
      const baseScreenY = BASE_Y + BH + S.cam;
      if (baseScreenY < H + 40) {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.beginPath(); ctx.ellipse(W / 2, Math.min(H - 8, baseScreenY + 10), 110, 12, 0, 0, Math.PI * 2); ctx.fill();
      }
      // moving block
      if (S.started && !S.over && S.moving) {
        const m = S.moving;
        m.x += m.dir * m.speed;
        if (m.dir === 1 && m.x > W) { m.x = W; m.dir = -1; }
        if (m.dir === -1 && m.x + m.w < 0) { m.x = -m.w; m.dir = 1; }
        // motion trail
        for (let i = 3; i >= 1; i--) {
          drawBlock(m.x - m.dir * i * 14, topY(S), m.w, m.hue, 0.12);
        }
        drawBlock(m.x, topY(S), m.w, m.hue);
      }
      // tower blocks
      S.tower.forEach((b, i) => {
        const y = BASE_Y - i * BH + S.cam;
        if (y > -BH && y < H + BH) drawBlock(b.x, y, b.w, hueFor(i));
      });
      // falling pieces
      for (const f of S.falling) {
        f.vy += 0.35; f.y += f.vy; f.rot += f.vr; f.alpha -= 0.02;
        ctx.save();
        ctx.translate(f.x + f.w / 2, f.y + BH / 2);
        ctx.rotate(f.rot);
        ctx.translate(-(f.x + f.w / 2), -(f.y + BH / 2));
        drawBlock(f.x, f.y, f.w, f.hue, Math.max(0, f.alpha));
        ctx.restore();
      }
      S.falling = S.falling.filter((f) => f.alpha > 0 && f.y < H + 60);
      // particles
      for (const pt of S.parts) {
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.15; pt.life--;
        ctx.globalAlpha = Math.max(0, pt.life / 28);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      S.parts = S.parts.filter((pt) => pt.life > 0);
      // floating texts (Perfect!)
      ctx.textAlign = 'center';
      for (const fl of S.floats) {
        fl.y -= 1; fl.life--;
        ctx.globalAlpha = Math.max(0, fl.life / 50);
        ctx.font = '800 26px sans-serif';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(120,53,15,0.7)';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.globalAlpha = 1;
      }
      S.floats = S.floats.filter((fl) => fl.life > 0);
      // big score
      if (S.started) {
        ctx.font = '800 44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.strokeText(String(S.score), W / 2, 18);
        ctx.fillStyle = '#fff';
        ctx.fillText(String(S.score), W / 2, 18);
        if (S.combo >= 2) {
          ctx.font = '800 18px sans-serif';
          ctx.fillStyle = '#fde68a';
          ctx.fillText('🔥 Combo ×' + S.combo, W / 2, 70);
        }
      }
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
        await supabase.rpc('game_heartbeat', { p_game: 'stack', p_score: Math.floor(S.score) });
      } catch (e) {
        console.error(e);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [started, over]);

  // Keyboard: Space = drop
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!g.current) startGame();
        else drop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onTap = () => {
    if (!g.current) { startGame(); return; }
    drop();
  };

  return (
    <div className="snake-wrap" style={{ background: 'linear-gradient(160deg,#60a5fa,#c4b5fd 55%,#f9a8d4)', border: '2px solid rgba(253,230,138,0.7)' }}>
      <div className="snake-top" style={{ background: 'linear-gradient(90deg,#7c3aed,#db2777)', border: '2px solid #fbbf24' }}>
        <span>🏆 {score}</span>
        <span>সেরা: {best}</span>
        <button onClick={onExit}>✕</button>
      </div>
      <div className="snake-board">
        <canvas ref={canvasRef} width={W * SCALE} height={H * SCALE} style={{ width: '100%', height: 'auto' }} onPointerDown={onTap} />
        {!started && (
          <div className="snake-start" style={{ background: 'transparent' }}>
            <h3 style={{ color: '#fff', fontSize: 30, margin: 0, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>🧱 Stack Tower</h3>
            <p>ট্যাপ করে ব্লক বসান — Perfect হলে combo!</p>
            <button onClick={startGame}>▶️ খেলুন</button>
          </div>
        )}
        {over && (
          <div className="snake-over" style={{ background: 'linear-gradient(160deg, rgba(124,58,237,0.92), rgba(0,0,0,0.8))' }}>
            <h3>খেলা শেষ!</h3>
            <p>স্কোর: <b>{score}</b></p>
            <p>সেরা: <b>{best}</b></p>
            <button onClick={startGame}>🔄 আবার খেলুন</button>
            <button onClick={onExit}>বের হোন</button>
          </div>
        )}
      </div>
      <p style={{ color: '#fff', fontSize: 13, textAlign: 'center', margin: '8px 0 0' }}>👆 ট্যাপ = ব্লক বসানো • Perfect হলে +২</p>
      <p style={{ color: '#fde68a', fontSize: 12, textAlign: 'center', margin: '4px 0 0' }}>🪙 ১ মিনিট গেম খেললে ১ কয়েন</p>
    </div>
  );
}
