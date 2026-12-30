// Both the interactive game and Mini Khubaib's TV use the same simulation.
// The caller owns the clock, so the TV never starts a second frame loop.
export function createRally(g, play, onServe, onScore) {
  let x,
    y,
    vx,
    vy,
    px = 210,
    tiles,
    lives,
    run = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const colors = ["#ff94bf", "#aca0ff", "#5ffce4"];
  const sparks = [];
  function hit(cue, color) {
    play(cue);
    if (reduced.matches) return;
    for (let i = 0; i < 8 && sparks.length < 32; i++) {
      const angle = (i * Math.PI) / 4;
      sparks.push({
        x,
        y,
        dx: Math.cos(angle) * 75,
        dy: Math.sin(angle) * 75,
        color,
        life: 0.22,
      });
    }
  }
  function reset() {
    tiles = Array(15).fill(true);
    lives = 3;
    serve();
  }
  function serve() {
    sparks.length = 0;
    x = px;
    y = 278;
    vx = 141;
    vy = -213;
    run = false;
    onServe?.(lives && tiles.includes(true) ? "Serve" : "Replay");
    draw();
  }
  function tally() {
    return 15 - tiles.filter(Boolean).length;
  }
  function draw() {
    g.fillStyle = "#0e1024";
    g.fillRect(0, 0, 420, 330);
    tiles.forEach((on, i) => {
      if (!on) return;
      g.fillStyle = colors[Math.floor(i / 5)];
      g.fillRect(13 + (i % 5) * 80, 22 + Math.floor(i / 5) * 28, 74, 21);
    });
    g.fillStyle = "#a4fbe1";
    g.fillRect(px - 47, 290, 94, 10);
    if (!reduced.matches) {
      for (const spark of sparks) {
        g.globalAlpha = spark.life / 0.22;
        g.fillStyle = spark.color;
        g.fillRect(spark.x - 2, spark.y - 2, 4, 4);
      }
      if (run) {
        g.fillStyle = "#ffe5ad";
        for (let i = 1; i <= 4; i++) {
          g.globalAlpha = 0.4 - i * 0.08;
          g.beginPath();
          g.arc(x - vx * i * 0.022, y - vy * i * 0.022, 7 - i, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    g.fillStyle = "#fff4c3";
    g.beginPath();
    g.arc(x, y, 7, 0, Math.PI * 2);
    g.fill();
    if (!onScore) return;
    const score =
      tally() === 15
        ? "You cleared it!"
        : !lives
          ? "Game over · " + tally() + "/15"
          : tally() + "/15 · " + lives + (lives === 1 ? " life" : " lives");
    onScore(score);
  }
  function move(v) {
    px = Math.min(371, Math.max(49, v));
    if (!run) {
      x = px;
      draw();
    }
  }
  function tick(dt, direction) {
    if (!run) return;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.life -= dt;
      if (spark.life <= 0) sparks.splice(i, 1);
      else {
        spark.x += spark.dx * dt;
        spark.y += spark.dy * dt;
      }
    }
    if (direction === undefined) {
      // Follow the ball with a slight bias so returns vary across the board.
      const target = x + Math.sin(tally() * 2.7 + 0.7) * 29;
      move(px + Math.max(-dt * 365, Math.min(dt * 365, target - px)));
    } else move(px + direction * dt * 383);
    for (let k = 0; k < 5; k++) {
      let ox = x,
        oy = y;
      x += (vx * dt) / 5;
      y += (vy * dt) / 5;
      if (x < 7 || x > 413) {
        play("wall");
        vx *= -1;
        x = ox;
      }
      if (y < 7) {
        vy = Math.abs(vy);
        y = 7;
        play("wall");
      }
      if (y >= 283 && oy < 283 && Math.abs(x - px) < 53) {
        vy = -Math.abs(vy);
        vx = (x - px) * 5.1;
        y = 282;
        hit("paddle", "#a4fbe1");
      }
      if (y > 337) {
        lives--;
        play(lives ? "miss" : "over");
        serve();
        return;
      }
      for (let i = 0; i < 15; i++) {
        let bx = (i % 5) * 80 + 13,
          by = 22 + Math.floor(i / 5) * 28;
        if (tiles[i] && x > bx - 7 && x < bx + 81 && y > by - 7 && y < by + 28) {
          tiles[i] = false;
          if (oy <= by - 7 || oy >= by + 28) vy *= -1;
          else vx *= -1;
          if (!tiles.includes(true)) {
            play("win");
            serve();
            return;
          }
          hit("tile", colors[Math.floor(i / 5)]);
          break;
        }
      }
    }
    draw();
  }
  function start() {
    if (!lives || !tiles.includes(true)) reset();
    run = true;
  }
  function pause() {
    run = false;
    draw();
  }
  reset();
  return {
    move,
    tick,
    start,
    pause,
    reset,
    get score() {
      return tally();
    },
    get finished() {
      return !lives || !tiles.includes(true);
    },
    get running() {
      return run;
    },
  };
}

// Only the visitor's game emits analytics. The TV simulation is autonomous.
export function playGame(root, play, onRound) {
  let active = false;
  const $ = (id) => root.querySelector("#" + id);
  const c = $("board");
  const game = createRally(
    c.getContext("2d"),
    play,
    (label) => {
      $("start").textContent = label;
    },
    (score) => {
      if ($("score").textContent !== score) $("score").textContent = score;
    },
  );
  let raf = 0,
    last = 0,
    keys = {};
  function tick(t) {
    const dt = Math.min(0.045, (t - last) / 1000);
    last = t;
    game.tick(dt, Number(!!keys.ArrowRight) - Number(!!keys.ArrowLeft));
    if (game.finished) {
      active = false;
      onRound(game.score === 15 ? "won" : "lost", game.score);
    } else if (game.running) raf = requestAnimationFrame(tick);
  }
  function finger(e) {
    let r = c.getBoundingClientRect();
    game.move(((e.clientX - r.left) * 420) / r.width);
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    finger(e);
  };
  c.onpointermove = (e) => {
    if (e.buttons || e.pointerType === "mouse") finger(e);
  };
  let key = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      keys[e.key] = e.type === "keydown";
      e.preventDefault();
    }
  };
  document.addEventListener("keydown", key);
  document.addEventListener("keyup", key);
  function pause() {
    keys = {};
    if (!game.running) return;
    game.pause();
    cancelAnimationFrame(raf);
    $("start").textContent = "Resume";
  }
  document.addEventListener("visibilitychange", pause);
  $("start").onclick = () => {
    if (game.running) {
      play("tap");
      pause();
      return;
    }
    play("serve");
    game.start();
    if (!active) {
      active = true;
      onRound("started", 0);
    }
    $("start").textContent = "Pause";
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  return () => {
    if (active) onRound("abandoned", game.score);
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", pause);
    document.removeEventListener("keydown", key);
    document.removeEventListener("keyup", key);
  };
}
