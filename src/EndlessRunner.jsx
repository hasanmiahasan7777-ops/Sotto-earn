import React, { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase.js";
import "./EndlessRunner.css";

const LANES = [-1, 0, 1];

export default function EndlessRunner({ onBack }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [status, setStatus] = useState("ready");
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [best, setBest] = useState(
    Number(localStorage.getItem("runnerBest") || 0)
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    let raf;
    let last = 0;
    let spawnTimer = 0;
    let uiTimer = 0;

    const game = {
      running: false,
      lane: 0,
      playerY: 0,
      jump: 0,
      sliding: 0,
      score: 0,
      coins: 0,
      speed: 0.34,
      distance: 0,
      objects: [],
      particles: [],
      over: false,
      lastSpawn: 0,
    };

    gameRef.current = game;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    function project(lane, z) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const depth = Math.max(0, Math.min(1, z));
      const scale = 0.15 + depth * 1.25;
      const horizon = h * 0.25;
      const roadWidth = w * (0.12 + depth * 0.76);
      const center = w / 2;
      return {
        x: center + lane * roadWidth * 0.29,
        y: horizon + depth * h * 0.76,
        scale,
      };
    }

    function roundedRect(x, y, w, h, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    }

    function drawBackground() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#75c8ff");
      sky.addColorStop(0.5, "#d8f4ff");
      sky.addColorStop(1, "#a8d89b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,.8)";
      for (let i = 0; i < 5; i++) {
        const x = ((i * 177 + game.distance * 8) % (w + 100)) - 50;
        const y = 40 + (i % 3) * 36;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.arc(x + 22, y - 8, 24, 0, Math.PI * 2);
        ctx.arc(x + 45, y, 17, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant city
      for (let i = 0; i < 13; i++) {
        const bw = w / 13 + 2;
        const bh = 35 + (i * 29) % 85;
        ctx.fillStyle = i % 2 ? "#77a8a3" : "#91b9a7";
        ctx.fillRect(i * bw, h * 0.25 - bh, bw - 3, bh);
        ctx.fillStyle = "#e9f3c9";
        for (let j = 0; j < 3; j++) {
          ctx.fillRect(i * bw + 5, h * 0.25 - bh + 12 + j * 18, 5, 7);
        }
      }

      // Ground
      ctx.fillStyle = "#65a95c";
      ctx.fillRect(0, h * 0.25, w, h);

      // Road
      const road = ctx.createLinearGradient(0, h * .25, 0, h);
      road.addColorStop(0, "#555d68");
      road.addColorStop(1, "#242b36");
      ctx.fillStyle = road;
      ctx.beginPath();
      ctx.moveTo(w * .44, h * .25);
      ctx.lineTo(w * .56, h * .25);
      ctx.lineTo(w * .99, h);
      ctx.lineTo(w * .01, h);
      ctx.closePath();
      ctx.fill();

      // Road edges
      ctx.strokeStyle = "#f5d66b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * .44, h * .25);
      ctx.lineTo(w * .01, h);
      ctx.moveTo(w * .56, h * .25);
      ctx.lineTo(w * .99, h);
      ctx.stroke();

      // Moving lane lines
      for (let i = 0; i < 12; i++) {
        const z = ((i / 12 + game.distance * .65) % 1);
        const y = h * .25 + z * h * .75;
        const roadWidth = w * (.12 + z * .76);
        const x = w / 2;
        const lineW = 2 + z * 5;
        ctx.fillStyle = "rgba(255,255,255,.75)";
        ctx.fillRect(x - roadWidth * .29 - lineW / 2, y, lineW, 8 + z * 20);
        ctx.fillRect(x + roadWidth * .29 - lineW / 2, y, lineW, 8 + z * 20);
      }

      // Side trees
      for (let i = 0; i < 9; i++) {
        const z = ((i / 9 + game.distance * .4) % 1);
        const y = h * .25 + z * h * .7;
        const size = 8 + z * 35;
        const offset = w * (.08 + z * .4);
        [-1, 1].forEach(side => {
          const x = w / 2 + side * (w * .16 + offset);
          ctx.fillStyle = "#765139";
          ctx.fillRect(x - size * .1, y - size, size * .2, size);
          ctx.fillStyle = "#18834d";
          ctx.beginPath();
          ctx.arc(x, y - size, size * .65, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    function drawPlayer() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const p = project(game.lane, 1);
      const jumpHeight = game.jump > 0 ? Math.sin(game.jump * Math.PI) * 95 : 0;
      const slide = game.sliding > 0;
      const x = p.x;
      const y = h * .82 - jumpHeight;
      const s = Math.min(w / 390, 1.2);

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,.3)";
      ctx.beginPath();
      ctx.ellipse(x, h * .88, 30 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);

      if (slide) {
        roundedRect(-26, -22, 52, 24, 10, "#1262d4");
        ctx.fillStyle = "#f2b17d";
        ctx.beginPath();
        ctx.arc(24, -17, 13, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Legs
        roundedRect(-15, -32, 12, 34, 5, "#202a48");
        roundedRect(4, -32, 12, 34, 5, "#202a48");

        // Shoes
        roundedRect(-20, -5, 20, 9, 4, "#ffb12b");
        roundedRect(2, -5, 20, 9, 4, "#ffb12b");

        // Body
        roundedRect(-21, -83, 42, 53, 10, "#176de0");

        // Jacket detail
        roundedRect(-5, -81, 10, 45, 3, "#f4d44d");

        // Arms
        ctx.strokeStyle = "#eab18b";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-18, -72);
        ctx.lineTo(-29, -43);
        ctx.moveTo(18, -72);
        ctx.lineTo(29, -43);
        ctx.stroke();

        // Head
        ctx.fillStyle = "#eab18b";
        ctx.beginPath();
        ctx.arc(0, -98, 19, 0, Math.PI * 2);
        ctx.fill();

        // Hair
        ctx.fillStyle = "#30251e";
        ctx.beginPath();
        ctx.arc(0, -106, 19, Math.PI, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = "#172033";
        ctx.beginPath();
        ctx.arc(-7, -99, 2, 0, Math.PI * 2);
        ctx.arc(7, -99, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawObjects() {
      [...game.objects]
        .sort((a, b) => a.z - b.z)
        .forEach(obj => {
          const p = project(obj.lane, obj.z);
          const size = 12 + obj.z * 48;

          if (obj.type === "coin") {
            ctx.save();
            ctx.translate(p.x, p.y - size);
            ctx.scale(.7 + Math.abs(Math.sin(Date.now() / 150)) * .3, 1);
            ctx.fillStyle = "#ffca28";
            ctx.strokeStyle = "#fff19a";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, size * .38, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#a66a00";
            ctx.font = `bold ${size * .45}px Arial`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("$", 0, 1);
            ctx.restore();
          } else if (obj.type === "barrier") {
            roundedRect(
              p.x - size * .7,
              p.y - size * 1.2,
              size * 1.4,
              size * 1.2,
              5,
              "#e33c35"
            );
            roundedRect(
              p.x - size * .65,
              p.y - size * .8,
              size * 1.3,
              size * .25,
              3,
              "#ffd34f"
            );
          } else if (obj.type === "overhead") {
            roundedRect(
              p.x - size * .85,
              p.y - size * 1.5,
              size * 1.7,
              size * .42,
              6,
              "#8c47d9"
            );
          } else {
            roundedRect(
              p.x - size * .55,
              p.y - size * 1.7,
              size * 1.1,
              size * 1.7,
              7,
              "#3e566b"
            );
            roundedRect(
              p.x - size * .35,
              p.y - size * 1.5,
              size * .7,
              size * .35,
              4,
              "#f5d66b"
            );
          }
        });
    }

    function spawnObjects() {
      const lane = LANES[Math.floor(Math.random() * 3)];
      const roll = Math.random();
      const type =
        roll < .55 ? "coin" :
        roll < .72 ? "barrier" :
        roll < .86 ? "overhead" : "train";

      game.objects.push({ lane, z: 0, type, hit: false });

      if (type !== "coin" && Math.random() > .45) {
        const other = LANES.filter(l => l !== lane);
        game.objects.push({
          lane: other[Math.floor(Math.random() * other.length)],
          z: 0,
          type: "coin",
          hit: false,
        });
      }
    }

    function endGame() {
      game.running = false;
      game.over = true;
      setStatus("over");
      setScore(Math.floor(game.score));
      setCoins(game.coins);

      const finalScore = Math.floor(game.score);
      if (finalScore > best) {
        setBest(finalScore);
        localStorage.setItem("runnerBest", String(finalScore));
      }
    }

    function update(dt) {
      if (!game.running) return;

      game.distance += dt * game.speed;
      game.score += dt * 12;
      game.speed = Math.min(.34 + game.score / 10000, .85);
      game.jump = Math.max(0, game.jump - dt * 1.7);
      game.sliding = Math.max(0, game.sliding - dt);

      spawnTimer += dt;
      if (spawnTimer > Math.max(.65, 1.25 - game.score / 5000)) {
        spawnObjects();
        spawnTimer = 0;
      }

      game.objects.forEach(obj => {
        obj.z += dt * game.speed;

        if (!obj.hit && obj.z > .88 && obj.z < 1.02 &&
            obj.lane === game.lane) {
          obj.hit = true;

          if (obj.type === "coin") {
            game.coins += 1;
            setCoins(game.coins);
            game.score += 5;
          } else {
            const safeJump = obj.type === "barrier" && game.jump > .12;
            const safeSlide = obj.type === "overhead" && game.sliding > .1;

            if (!safeJump && !safeSlide) {
              endGame();
            }
          }
        }
      });

      game.objects = game.objects.filter(obj => obj.z < 1.15);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      drawBackground();
      drawObjects();
      drawPlayer();
    }

    function loop(time) {
      const dt = Math.min((time - last) / 1000 || 0, .04);
      last = time;
      update(dt);
      draw();

      uiTimer += dt;
      if (uiTimer > .2) {
        setScore(Math.floor(game.score));
        uiTimer = 0;
      }

      raf = requestAnimationFrame(loop);
    }

    raf = requestAnimationFrame(loop);

    function handleKey(e) {
      if (e.key === "ArrowLeft" || e.key === "a") {
        game.lane = Math.max(-1, game.lane - 1);
      }
      if (e.key === "ArrowRight" || e.key === "d") {
        game.lane = Math.min(1, game.lane + 1);
      }
      if (e.key === "ArrowUp" || e.key === " ") {
        game.jump = 1;
      }
      if (e.key === "ArrowDown") {
        game.sliding = .65;
      }
    }

    window.addEventListener("keydown", handleKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Coin heartbeat — Snake er moto: 1 min = 1 coin (server RPC game_heartbeat)
  useEffect(() => {
    if (status !== "playing") return;
    const id = setInterval(async () => {
      const g = gameRef.current;
      if (!g?.running) return;
      try {
        await supabase.rpc("game_heartbeat", { p_game: "temple", p_score: Math.floor(g.score) });
      } catch (e) {
        console.error(e);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [status]);

  function startGame() {
    const g = gameRef.current;
    Object.assign(g, {
      running: true,
      lane: 0,
      jump: 0,
      sliding: 0,
      score: 0,
      coins: 0,
      speed: .34,
      distance: 0,
      objects: [],
      over: false,
    });
    setScore(0);
    setCoins(0);
    setStatus("playing");
  }

  function moveLane(direction) {
    const g = gameRef.current;
    if (!g?.running) return;
    g.lane = Math.max(-1, Math.min(1, g.lane + direction));
  }

  function jump() {
    const g = gameRef.current;
    if (g?.running) g.jump = 1;
  }

  function slide() {
    const g = gameRef.current;
    if (g?.running) g.sliding = .65;
  }

  const touchStart = useRef(null);

  function onTouchStart(e) {
    touchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }

  function onTouchEnd(e) {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 25) {
      moveLane(dx > 0 ? 1 : -1);
    } else if (Math.abs(dy) > 25) {
      if (dy < 0) jump();
      else slide();
    }
    touchStart.current = null;
  }

  return (
    <div className="runner-page">
      <header className="runner-header">
        <button onClick={onBack || (() => window.history.back())}>←</button>
        <div>
          <b>SottoEarn</b>
          <small>ENDLESS RUNNER</small>
        </div>
        <span>🏆 {best}</span>
      </header>

      <div className="runner-hud">
        <div><small>SCORE</small><b>{score}</b></div>
        <div><small>COINS</small><b>🪙 {coins}</b></div>
        <div><small>BEST</small><b>{best}</b></div>
      </div>

      <div
        className="runner-stage"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <canvas ref={canvasRef} />

        {status !== "playing" && (
          <div className="runner-overlay">
            {status === "ready" ? (
              <>
                <div className="runner-logo">🏃</div>
                <h1>ENDLESS RUNNER</h1>
                <p>দৌড়াও, বাধা এড়াও, Coin সংগ্রহ করো!</p>
                <button className="runner-main-btn" onClick={startGame}>
                  ▶ PLAY NOW
                </button>
              </>
            ) : (
              <>
                <div className="runner-logo">🏁</div>
                <h1>GAME OVER</h1>
                <p>Your Score: {score}</p>
                <p>Collected Coins: 🪙 {coins}</p>
                <p>🪙 1 মিনিট খেললে 1 কয়েন — Wallet e auto joma hobe।</p>
                <button className="runner-secondary-btn" onClick={startGame}>
                  ↻ PLAY AGAIN
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="runner-controls">
        <button onClick={() => moveLane(-1)}>←</button>
        <button onClick={jump}>⬆ JUMP</button>
        <button onClick={slide}>⬇ SLIDE</button>
        <button onClick={() => moveLane(1)}>→</button>
      </div>

      <div className="runner-instructions">
        <span>← → Move</span>
        <span>↑ Jump</span>
        <span>↓ Slide</span>
        <span>🪙 1 মিনিট খেললে 1 কয়েন</span>
      </div>
    </div>
  );
}
