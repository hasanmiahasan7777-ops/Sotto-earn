import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Block Puzzle — upor theke block pore, 3 ta ek rong millei clear
// Portrait game. Tap column -> block pore. Target score puron hole porer level.
const COLS = 6, ROWS = 9, CELL = 52, GAP = 6, PAD = 9, TOP = 10;
const BW = COLS * CELL + (COLS - 1) * GAP; // 342
const BH = ROWS * CELL + (ROWS - 1) * GAP; // 516
const W = 360, H = TOP + BH + 10; // 536
const SCALE = 2; // 2x resolution — phone e sharp dekhabe
const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'];
const DARK = ['#b91c1c', '#b45309', '#15803d', '#1d4ed8', '#7e22ce'];
const colorCountForLevel = (lv) => (lv <= 2 ? 3 : lv <= 4 ? 4 : 5);
const targetForLevel = (lv) => 300 * lv;

export default function BlockPuzzle({ onExit, onScore }) {
  const canvasRef = useRef(null);
  const g = useRef(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('blockpuzzle-best') || 0));
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState(300);
  const [nextColor, setNextColor] = useState(0);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  const [selCol, setSelCol] = useState(2);
  const [hint, setHint] = useState('👆 Column e tap kore block felun — 3 ta ek rong millei clear!');

  function emptyGrid() { return Array.from({ length: ROWS }, () => Array(COLS).fill(-1)); }
  // Shurute nicher 3 row block diye vora thakbe — board rongin lagbe, khali lagbe na
  function freshGrid(n) {
    const grid = emptyGrid();
    for (let r = ROWS - 3; r < ROWS; r++) for (let c = 0; c < COLS; c++) grid[r][c] = randColor(n);
    // Shurutei kono 3+ match thakle oi cell gula abar roll koro
    for (let t = 0; t < 20; t++) {
      const groups = findGroups(grid);
      if (!groups.length) break;
      for (const grp of groups) for (const [r, c] of grp) grid[r][c] = randColor(n);
    }
    return grid;
  }
  function randColor(n) { return Math.floor(Math.random() * n); }
  function cellX(c) { return PAD + c * (CELL + GAP); }
  function cellY(r) { return TOP + r * (CELL + GAP); }

  function initState(lv) {
    const n = colorCountForLevel(lv);
    const nx = randColor(n);
    setNextColor(nx);
    return {
      grid: freshGrid(n), falling: [], parts: [], floats: [],
      score: 0, level: lv, target: targetForLevel(lv),
      started: true, over: false, levelDone: false, next: nx, selCol: 2, colors: n,
    };
  }

  function startGame() {
    g.current = initState(1);
    setScore(0); setLevel(1); setTarget(300); setOver(false); setLevelDone(false);
    setSelCol(2); setStarted(true);
    setHint('👆 Column e tap kore block felun — 3 ta ek rong millei clear!');
  }

  // ---- matching: 3+ connected same-color blocks ----
  function findGroups(grid) {
    const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const groups = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] < 0 || seen[r][c]) continue;
        const col = grid[r][c], stack = [[r, c]], grp = [];
        seen[r][c] = true;
        while (stack.length) {
          const [cr, cc] = stack.pop();
          grp.push([cr, cc]);
          for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nr = cr + dr, nc = cc + dc;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
            if (seen[nr][nc] || grid[nr][nc] !== col) continue;
            seen[nr][nc] = true;
            stack.push([nr, nc]);
          }
        }
        if (grp.length >= 3) groups.push(grp);
      }
    }
    return groups;
  }

  function applyGravity(grid) {
    for (let c = 0; c < COLS; c++) {
      const stack = [];
      for (let r = ROWS - 1; r >= 0; r--) if (grid[r][c] >= 0) stack.push(grid[r][c]);
      for (let r = ROWS - 1, i = 0; r >= 0; r--, i++) grid[r][c] = i < stack.length ? stack[i] : -1;
    }
  }

  function resolveBoard() {
    const S = g.current;
    let chain = 0, gained = 0;
    for (;;) {
      const groups = findGroups(S.grid);
      if (!groups.length) break;
      chain++;
      for (const grp of groups) {
        const pts = grp.length * (10 + (chain - 1) * 5);
        gained += pts;
        const [mr, mc] = grp[0];
        S.floats.push({ x: cellX(mc) + CELL / 2, y: cellY(mr), text: '+' + pts, life: 45 });
        for (const [r, c] of grp) {
          for (let k = 0; k < 6; k++) S.parts.push({ x: cellX(c) + CELL / 2, y: cellY(r) + CELL / 2, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5 - 1, life: 22, color: COLORS[S.grid[r][c]] });
          S.grid[r][c] = -1;
        }
      }
      applyGravity(S.grid);
    }
    if (gained > 0) {
      S.score += gained;
      setScore(S.score);
      if (onScore) onScore(S.score);
      // Level target puron?
      if (S.score >= S.target) {
        const bonus = 50 * S.level;
        S.score += bonus;
        setScore(S.score);
        if (onScore) onScore(S.score);
        S.levelDone = true;
        setLevelDone(true);
        return;
      }
    }
    // Game over: uporer row full
    if (S.grid[0].every((v) => v >= 0)) {
      S.over = true;
      setOver(true);
      const b = Math.max(Number(localStorage.getItem('blockpuzzle-best') || 0), S.score);
      localStorage.setItem('blockpuzzle-best', String(b));
      setBest(b);
    }
  }

  function nextLevel() {
    const S = g.current;
    const lv = S.level + 1;
    S.level = lv; setLevel(lv);
    S.target = targetForLevel(lv); setTarget(S.target);
    S.colors = colorCountForLevel(lv);
    S.grid = freshGrid(S.colors);
    S.next = randColor(S.colors); setNextColor(S.next);
    S.levelDone = false; setLevelDone(false);
    setHint('🎉 Level ' + lv + ' — target ' + S.target + ' score!');
  }

  function dropBlock(col) {
    const S = g.current;
    if (!S || !S.started || S.over || S.levelDone || S.falling.length) return;
    if (S.grid[0][col] >= 0) { setHint('⚠️ Ei column vora! Onno column e felun.'); return; }
    let row = ROWS - 1;
    while (row >= 0 && S.grid[row][col] >= 0) row--;
    S.falling.push({ col, row, y: TOP - CELL, color: S.next });
    S.next = randColor(S.colors);
    setNextColor(S.next);
    S.selCol = col; setSelCol(col);
    setHint('👆 Column e tap kore block felun — 3 ta ek rong millei clear!');
  }

  // ---- draw loop ----
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); // 2x sharp
    let raf;
    const tick = () => {
      const S = g.current;
      raf = requestAnimationFrame(tick);
      // background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0f766e'); bg.addColorStop(1, '#042f2e');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // board panel
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, PAD - 5, TOP - 5, BW + 10, BH + 10, 14); ctx.fill();
      if (!S) return;
      // empty cells
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        rr(ctx, cellX(c), cellY(r), CELL, CELL, 10); ctx.fill();
      }
      // selected column highlight
      if (S.started && !S.over && !S.levelDone) {
        ctx.fillStyle = 'rgba(251,191,36,0.07)';
        rr(ctx, cellX(S.selCol), TOP - 5, CELL, BH + 10, 10); ctx.fill();
        // next-block ghost above the column
        const gx = cellX(S.selCol), gy = TOP - CELL - 4;
        if (gy > -CELL) {
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = COLORS[S.next];
          rr(ctx, gx + 8, 2, CELL - 16, CELL - 16, 10); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      // locked blocks
      const drawBlock = (x, y, ci) => {
        const grad = ctx.createLinearGradient(x, y, x, y + CELL);
        grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.25, COLORS[ci]); grad.addColorStop(1, DARK[ci]);
        ctx.fillStyle = grad;
        rr(ctx, x, y, CELL, CELL, 12); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
        rr(ctx, x + 1, y + 1, CELL - 2, CELL - 2, 11); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        rr(ctx, x + 6, y + 5, CELL - 12, 14, 7); ctx.fill();
        // choto sparkle
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(x + CELL - 12, y + 12, 3, 0, Math.PI * 2); ctx.fill();
      };
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (S.grid[r][c] >= 0) drawBlock(cellX(c), cellY(r), S.grid[r][c]);
      }
      // falling blocks
      for (const f of S.falling) {
        f.y += 16;
        if (f.y >= cellY(f.row)) {
          f.y = cellY(f.row);
          S.grid[f.row][f.col] = f.color;
          S.falling = S.falling.filter((x) => x !== f);
          resolveBoard();
        }
        drawBlock(cellX(f.col), f.y, f.color);
      }
      // particles
      for (const p of S.parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
        ctx.globalAlpha = Math.max(0, p.life / 22);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      S.parts = S.parts.filter((p) => p.life > 0);
      // floating score texts
      ctx.font = '800 20px sans-serif'; ctx.textAlign = 'center';
      for (const f of S.floats) {
        f.y -= 1.2; f.life--;
        ctx.globalAlpha = Math.max(0, f.life / 45);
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
        await supabase.rpc('game_heartbeat', { p_game: 'blockpuzzle', p_score: Math.floor(S.score) });
      } catch (e) {
        console.error(e);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [started, over]);

  // Keyboard: arrow = column, Space/Enter = drop
  useEffect(() => {
    const onKey = (e) => {
      const S = g.current;
      if (!S || !S.started) return;
      if (e.key === 'ArrowLeft') { const c = Math.max(0, S.selCol - 1); S.selCol = c; setSelCol(c); }
      if (e.key === 'ArrowRight') { const c = Math.min(COLS - 1, S.selCol + 1); S.selCol = c; setSelCol(c); }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dropBlock(S.selCol); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onTap = (e) => {
    const S = g.current;
    if (!S || !S.started) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (W / rect.width);
    let col = Math.floor((x - PAD) / (CELL + GAP));
    col = Math.max(0, Math.min(COLS - 1, col));
    dropBlock(col);
  };

  return (
    <div className="snake-wrap" style={{ background: 'linear-gradient(160deg,#042f2e,#0f766e 55%,#064e3b)', border: '2px solid rgba(245,158,11,0.65)' }}>
      <div className="snake-top" style={{ background: 'linear-gradient(90deg,#78350f,#b45309)', border: '2px solid #fbbf24' }}>
        <span>🏆 {score}</span>
        <span>Level {level} • 🎯 {score}/{target}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12 }}>পরের</span>
          <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: 5, background: COLORS[nextColor], border: '2px solid #fff' }} />
          <button onClick={onExit}>✕</button>
        </span>
      </div>
      <div className="snake-board">
        <canvas ref={canvasRef} width={W * SCALE} height={H * SCALE} style={{ width: '100%', height: 'auto' }} onPointerDown={onTap} />
        {!started && (
          <div className="snake-start">
            <h3 style={{ color: '#fff', fontSize: 26, margin: 0, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>🧩 Block Puzzle</h3>
            <p>উপর থেকে ব্লক পরবে — কলামে ট্যাপ করে ফেলুন। ৩টা এক রঙ মিললেই ক্লিয়ার!</p>
            <button onClick={startGame}>▶️ খেলুন</button>
          </div>
        )}
        {levelDone && (
          <div className="snake-over">
            <h3>🎉 Level {level} Complete!</h3>
            <p>বোনাস: <b>+{50 * level}</b></p>
            <p>পরের লেভেল: <b>Level {level + 1}</b> • টার্গেট {targetForLevel(level + 1)}</p>
            <button onClick={nextLevel}>▶️ পরের লেভেল</button>
          </div>
        )}
        {over && (
          <div className="snake-over">
            <h3>খেলা শেষ!</h3>
            <p>স্কোর: <b>{score}</b></p>
            <p>সেরা: <b>{best}</b></p>
            <p>Level: <b>{level}</b></p>
            <button onClick={startGame}>🔄 আবার খেলুন</button>
            <button onClick={onExit}>বের হোন</button>
          </div>
        )}
      </div>
      <p style={{ color: '#fff', fontSize: 13, textAlign: 'center', margin: '8px 0 0' }}>{hint}</p>
      <p style={{ color: '#fde68a', fontSize: 12, textAlign: 'center', margin: '4px 0 0' }}>🪙 ১ মিনিট গেম খেললে ১ কয়েন</p>
    </div>
  );
}
