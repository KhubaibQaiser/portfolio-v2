export function playGame(root) {
  const $ = (id) => root.querySelector("#" + id);
  let c = $("board"),
    g = c.getContext("2d"),
    x,
    y,
    vx,
    vy,
    px = 210,
    tiles,
    lives,
    run = false,
    raf = 0,
    last = 0,
    keys = {};
  function reset() {
    tiles = Array(15).fill(true);
    lives = 3;
    serve();
  }
  function serve() {
    x = px;
    y = 278;
    vx = 141;
    vy = -213;
    run = false;
    $("start").textContent = lives && tiles.includes(true) ? "Serve" : "Replay";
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
      g.fillStyle = ["#ff94bf", "#aca0ff", "#5ffce4"][Math.floor(i / 5)];
      g.fillRect(13 + (i % 5) * 80, 22 + Math.floor(i / 5) * 28, 74, 21);
    });
    g.fillStyle = "#a4fbe1";
    g.fillRect(px - 47, 290, 94, 10);
    g.fillStyle = "#fff4c3";
    g.beginPath();
    g.arc(x, y, 7, 0, Math.PI * 2);
    g.fill();
    $("score").textContent =
      tally() === 15
        ? "You cleared it!"
        : !lives
          ? "Game over · " + tally() + "/15"
          : tally() + "/15 · " + lives + " lives";
  }
  function move(v) {
    px = Math.min(371, Math.max(49, v));
    if (!run) {
      x = px;
      draw();
    }
  }
  function tick(t) {
    if (!run) return;
    let dt = Math.min(0.045, (t - last) / 1000);
    last = t;
    move(px + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 383);
    for (let k = 0; k < 5; k++) {
      let ox = x,
        oy = y;
      x += (vx * dt) / 5;
      y += (vy * dt) / 5;
      if (x < 7 || x > 413) {
        vx *= -1;
        x = ox;
      }
      if (y < 7) {
        vy = Math.abs(vy);
        y = 7;
      }
      if (y >= 283 && oy < 283 && Math.abs(x - px) < 53) {
        vy = -Math.abs(vy);
        vx = (x - px) * 5.1;
        y = 282;
      }
      if (y > 337) {
        lives--;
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
            serve();
            return;
          }
          break;
        }
      }
    }
    draw();
    raf = requestAnimationFrame(tick);
  }
  function finger(e) {
    let r = c.getBoundingClientRect();
    move(((e.clientX - r.left) * 420) / r.width);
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
  $("start").onclick = () => {
    if (!lives || !tiles.includes(true)) reset();
    run = !run;
    cancelAnimationFrame(raf);
    $("start").textContent = run ? "Pause" : "Resume";
    last = performance.now();
    if (run) raf = requestAnimationFrame(tick);
  };
  reset();
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", key);
    document.removeEventListener("keyup", key);
  };
}
