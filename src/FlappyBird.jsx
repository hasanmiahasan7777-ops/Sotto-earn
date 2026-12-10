import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Flappy Bird — tap kore pakhi uran, pipe er fak diye jan
// Portrait game. Tap / Space = flap. Pipe par hole +1, coin nile +5.
const W = 360, H = 640, SCALE = 2; // 2x resolution — phone e sharp dekhabe
const GRAV = 0.5, FLAP_V = -8.2, MAX_FALL = 11;
const BIRD_X = 90, BIRD_R = 16;
const PIPE_W = 66, PIPE_GAP = 150, PIPE_SPACE = 230, GROUND_H = 64;

export default function FlappyBird({ onExit, onScore }) {
  const canvasRef = useRef(null);
  const g = useRef(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('flappy-best') || 0));
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);

  function initState() {
    return {
      bird: { y: H * 0.42, v: 0, rot: 0 },
      pipes: [], parts: [], floats: [],
      clouds: [
        { x: 40, y: 80, s: 1 }, { x: 220, y: 140, s: 0.7 }, { x: 300, y: 60, s: 0.85 },
        { x: 140, y: 200, s: 0.6 }, { x: 30, y: 260, s: 0.8 },
      ],
      groundX: 0, score: 0, started: true, over: false,
      frame: 0, wing: 0, pipeCount: 0,
    };
  }

  function startGame() {
    g.current = initState();
    setScore(0); setOver(false); setStarted(true);
  }

  function speedFor(score) { return 2.4 + Math.min(1.8, score * 0.06); }

  function spawnPipe(S) {
    S.pipeCount++;
    const gapY = 120 + Math.random() * (H - GROUND_H - 240);
    const pipe = { x: W + 10, gapY, passed: false, idx: S.pipeCount, coin: null };
    if (S.pipeCount % 3 === 0) pipe.coin = { x: W + 10 + PIPE_W / 2, y: gapY, taken: false };
    S.pipes.push(pipe);
  }

  function flap() {
    const S = g.current;
    if (!S || !S.started || S.over) return;
    S.bird.v = FLAP_V;
    S.wing = 1;
  }

  function die(S) {
    if (S.over) return;
    S.over = true;
    setOver(true);
    for (let k = 0; k < 14; k++) S.parts.push({ x: BIRD_X, y: S.bird.y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6 - 2, life: 26, color: '#fde68a' });
    const b = Math.max(Number(localStorage.getItem('flappy-best') || 0), S.score);
    localStorage.setItem('flappy-best', String(b));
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

    const drawBird = (S) => {
      const b = S.bird;
      ctx.save();
      ctx.translate(BIRD_X, b.y);
      ctx.rotate(b.rot);
      // body
      const grad = ctx.createLinearGradient(0, -BIRD_R, 0, BIRD_R);
      grad.addColorStop(0, '#fef08a'); grad.addColorStop(0.5, '#facc15'); grad.addColorStop(1, '#eab308');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,53,15,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      // wing
      const wFlap = Math.sin(S.wing * 10) * 6;
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.ellipse(-6, 2 + wFlap, 10, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,53,15,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      // eye
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(6, -6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.arc(7.5, -6, 2.6, 0, Math.PI * 2); ctx.fill();
      // beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(13, -2); ctx.lineTo(24, 2); ctx.lineTo(13, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    };

    const drawPipe = (x, gapY) => {
      const topH = gapY - PIPE_GAP / 2, botY = gapY + PIPE_GAP / 2, botH = H - GROUND_H - botY;
      const grad = ctx.createLinearGradient(x, 0, x + PIPE_W, 0);
      grad.addColorStop(0, '#166534'); grad.addColorStop(0.35, '#22c55e'); grad.addColorStop(0.65, '#16a34a'); grad.addColorStop(1, '#14532d');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#052e16'; ctx.lineWidth = 2;
      // top pipe
      if (topH > 0) {
        ctx.fillRect(x, 0, PIPE_W, topH); ctx.strokeRect(x, 0, PIPE_W, topH);
        ctx.fillRect(x - 4, topH - 24, PIPE_W + 8, 24); ctx.strokeRect(x - 4, topH - 24, PIPE_W + 8, 24);
      }
      // bottom pipe
      if (botH > 0) {
        ctx.fillRect(x, botY, PIPE_W, botH); ctx.strokeRect(x, botY, PIPE_W, botH);
        ctx.fillRect(x - 4, botY, PIPE_W + 8, 24); ctx.strokeRect(x - 4, botY, PIPE_W + 8, 24);
      }
      // shine
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 8, 4, 8, Math.max(0, topH - 8));
      ctx.fillRect(x + 8, botY + 28, 8, Math.max(0, botH - 32));
    };

    const tick = () => {
      const S = g.current;
      raf = requestAnimationFrame(tick);
      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#38bdf8'); sky.addColorStop(0.7, '#bae6fd'); sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // sun
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(300, 70, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(254,240,138,0.35)';
      ctx.beginPath(); ctx.arc(300, 70, 36, 0, Math.PI * 2); ctx.fill();
      if (!S) return;
      S.frame++;
      // clouds
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const c of S.clouds) {
        if (S.started && !S.over) { c.x -= 0.4 * c.s; if (c.x < -70) { c.x = W + 40; c.y = 40 + Math.random() * 220; } }
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 30 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + 22 * c.s, c.y + 4, 20 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x - 22 * c.s, c.y + 4, 18 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // hills
      ctx.fillStyle = '#86efac';
      ctx.beginPath(); ctx.ellipse(60, H - GROUND_H + 10, 150, 46, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.ellipse(300, H - GROUND_H + 10, 170, 56, 0, Math.PI, 0); ctx.fill();

      if (S.started && !S.over) {
        const sp = speedFor(S.score);
        // bird physics
        const b = S.bird;
        b.v = Math.min(MAX_FALL, b.v + GRAV);
        b.y += b.v;
        b.rot = Math.max(-0.45, Math.min(1.25, b.v * 0.07));
        if (S.wing > 0) S.wing = Math.max(0, S.wing - 0.06);
        if (b.y < 14) { b.y = 14; b.v = 0; }
        // spawn pipes
        if (!S.pipes.length || S.pipes[S.pipes.length - 1].x < W - PIPE_SPACE) spawnPipe(S);
        // move pipes + collision + score
        for (const p of S.pipes) {
          p.x -= sp;
          if (p.coin) p.coin.x -= sp;
          if (!p.passed && p.x + PIPE_W < BIRD_X - BIRD_R) { p.passed = true; addScore(S, 1); }
          // collision (forgiving box)
          const bx1 = BIRD_X - 13, bx2 = BIRD_X + 13, by1 = b.y - 13, by2 = b.y + 13;
          const topH = p.gapY - PIPE_GAP / 2, botY = p.gapY + PIPE_GAP / 2;
          if (bx2 > p.x + 2 && bx1 < p.x + PIPE_W - 2 && (by1 < topH - 2 || by2 > botY + 2)) die(S);
          // coin collect
          if (p.coin && !p.coin.taken) {
            const dx = BIRD_X - p.coin.x, dy = b.y - p.coin.y;
            if (dx * dx + dy * dy < 28 * 28) {
              p.coin.taken = true;
              addScore(S, 5, p.coin.x, p.coin.y - 10);
              for (let k = 0; k < 8; k++) S.parts.push({ x: p.coin.x, y: p.coin.y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 20, color: '#fbbf24' });
            }
          }
        }
        S.pipes = S.pipes.filter((p) => p.x + PIPE_W > -20);
        // ground hit
        if (b.y + BIRD_R - 2 >= H - GROUND_H) { b.y = H - GROUND_H - BIRD_R + 2; die(S); }
        S.groundX = (S.groundX + sp) % 36;
      } else if (!S.started) {
        // start screen: bird bobs
        S.bird.y = H * 0.42 + Math.sin(S.frame * 0.08) * 8;
        S.bird.rot = 0;
      }
      // pipes
      for (const p of S.pipes) drawPipe(p.x, p.gapY);
      // coins
      for (const p of S.pipes) {
        if (p.coin && !p.coin.taken) {
          const bob = Math.sin(S.frame * 0.12) * 3;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath(); ctx.arc(p.coin.x, p.coin.y + bob, 12, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#fff7ed';
          ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('★', p.coin.x, p.coin.y + bob + 0.5);
        }
      }
      // ground
      ctx.fillStyle = '#a16207'; ctx.fillRect(0, H - GROUND_H, W, GROUND_H);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(0, H - GROUND_H, W, 16);
      ctx.fillStyle = '#16a34a';
      for (let x = -S.groundX; x < W; x += 36) ctx.fillRect(x, H - GROUND_H + 16, 18, GROUND_H - 16);
      // bird
      drawBird(S);
      // big score
      if (S.started) {
        ctx.font = '800 46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.strokeText(String(S.score), W / 2, 24);
        ctx.fillStyle = '#fff';
        ctx.fillText(String(S.score), W / 2, 24);
      }
      // particles
      for (const pt of S.parts) {
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.25; pt.life--;
        ctx.globalAlpha = Math.max(0, pt.life / 26);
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
        await supabase.rpc('game_heartbeat', { p_game: 'flappy', p_score: Math.floor(S.score) });
      } catch (e) {
        console.error(e);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [started, over]);

  // Keyboard: Space / ArrowUp = flap, also starts
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!g.current) startGame();
        else flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onTap = () => {
    if (!g.current) { startGame(); return; }
    flap();
  };

  return (
    <div className="snake-wrap" style={{ background: 'linear-gradient(160deg,#0ea5e9,#38bdf8 55%,#0369a1)', border: '2px solid rgba(253,230,138,0.7)' }}>
      <div className="snake-top" style={{ background: 'linear-gradient(90deg,#78350f,#b45309)', border: '2px solid #fbbf24' }}>
        <span>🏆 {score}</span>
        <span>সেরা: {best}</span>
        <button onClick={onExit}>✕</button>
      </div>
      <div className="snake-board">
        <canvas ref={canvasRef} width={W * SCALE} height={H * SCALE} style={{ width: '100%', height: 'auto' }} onPointerDown={onTap} />
        {!started && (
          <div className="snake-start" style={{ background: 'transparent' }}>
            <h3 style={{ color: '#fff', fontSize: 30, margin: 0, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>🐤 Flappy Bird</h3>
            <p>ট্যাপ করে পাখি উড়ান — পাইপের ফাঁক দিয়ে যান!</p>
            <button onClick={startGame}>▶️ খেলুন</button>
          </div>
        )}
        {over && (
          <div className="snake-over" style={{ background: 'linear-gradient(160deg, rgba(2,132,199,0.92), rgba(0,0,0,0.8))' }}>
            <h3>খেলা শেষ!</h3>
            <p>স্কোর: <b>{score}</b></p>
            <p>সেরা: <b>{best}</b></p>
            <button onClick={startGame}>🔄 আবার খেলুন</button>
            <button onClick={onExit}>বের হোন</button>
          </div>
        )}
      </div>
      <p style={{ color: '#fff', fontSize: 13, textAlign: 'center', margin: '8px 0 0' }}>👆 ট্যাপ = উড়াল • পাইপ পার হলে +১ • কয়েন নিলে +৫</p>
      <p style={{ color: '#fde68a', fontSize: 12, textAlign: 'center', margin: '4px 0 0' }}>🪙 ১ মিনিট গেম খেললে ১ কয়েন</p>
    </div>
  );
}
