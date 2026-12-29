import * as T from "three";
import { createWorld } from "./world";
import { disposeScene } from "./dispose";

// All listeners & GPU resources belong to this one mounted studio.
export async function mount(
  root,
  { signal, locations, open, play, failed, lite, onFocus, onPause },
) {
  const $ = (id) => root.querySelector("#" + id);
  const gl = $("gl"),
    modal = $("modal"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let tour,
    raf,
    dirty = true;
  const controller = new AbortController();
  const renderer = new T.WebGLRenderer({
    antialias: !lite,
    powerPreference: "low-power",
    canvas: gl,
  });
  let model;
  try {
    const yieldForInput = async () => {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise((resolve) => setTimeout(resolve, 0));
      signal.throwIfAborted();
    };
    await yieldForInput();
    model = await createWorld(
      renderer,
      lite,
      locations,
      () => {
        dirty = true;
      },
      yieldForInput,
    );
    await yieldForInput();
    if (renderer.getContext().isContextLost()) throw new Error("WebGL unavailable");
  } catch (e) {
    if (model) disposeScene(model.scene);
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    throw e;
  }
  const {
    V,
    pi,
    group,
    geos,
    solid,
    ball,
    cyl,
    ring,
    tube,
    cream,
    cut,
    world,
    scene,
    cam,
    me,
    guest,
    bots,
    wear,
    chair,
    desktop,
    lid,
    rail,
    hemi,
    sun,
    fillLight,
    portrait,
    circuits,
    duvet,
    sleepNote,
    latch,
    slider,
    steam,
    earth,
    pulses,
    dining,
    kitchen,
    atlas,
    bedroom,
    desk,
    lounge,
    tv,
    espresso,
    bath,
    bathDoor,
    gym,
    puck,
    throwBall: launch,
    bounce,
    speed,
    recall,
  } = model;
  // Reuse a single ground ripple for landings, with no extra animation loop.
  const ripple = new T.Mesh(
    new T.RingGeometry(0.91, 1, 32),
    new T.MeshBasicMaterial({ color: 0x80efd6, transparent: true, depthWrite: false }),
  );
  ripple.rotation.x = -pi / 2;
  ripple.visible = false;
  scene.add(ripple);
  let rippleAge = 1;
  function throwBall(...args) {
    play("toss");
    launch(...args);
  }
  let reboundDelay = 0;
  function advanceBall(dt) {
    const impact = bounce(dt, chairMoving, glassTravel);
    reboundDelay -= dt;
    if (impact > 1.1 && reboundDelay <= 0) {
      play("bounce", Math.min(1, impact / 6));
      reboundDelay = 0.09;
      if (!reduced.matches && puck.position.y < 0.8) {
        rippleAge = 0;
        ripple.position.set(puck.position.x, 0.035, puck.position.z);
      }
    }
    if (rippleAge < 1) {
      rippleAge = reduced.matches ? 1 : Math.min(1, rippleAge + dt * 4);
      ripple.visible = rippleAge < 1;
      ripple.material.opacity = (1 - rippleAge) * 0.65;
      ripple.scale.setScalar(0.28 + rippleAge * 0.5);
      dirty = true;
    }
  }
  function stopTour() {
    clearInterval(tour);
    tour = null;
    $("tour").textContent = "Tour";
  }

  function panel(key, guide) {
    stopTour();
    modal.close();
    open(key, guide);
  }
  const playGame = () => panel("play"),
    openAtlas = () => panel("experience");
  function show(title, markup) {
    stopTour();
    $("title").textContent = title;
    // Only static studio actions use this helper. CMS data is rendered by React.
    $("content").innerHTML = markup;
    if (!modal.open) modal.showModal();
  }
  $("close").onclick = () => modal.close();
  function actions(fn) {
    $("content").onclick = (e) => {
      let b = e.target.closest("[data-n]");
      if (b) fn(Number(b.dataset.n));
    };
  }
  function choices(list) {
    return list.map((l, i) => '<button data-n="' + i + '">' + l + "</button>").join("");
  }

  const closedEyes = group(me.head);
  for (let j of [-1, 1])
    tube(
      closedEyes,
      [
        [j * 0.126, -0.03, 0.522],
        [j * 0.21, -0.055, 0.501],
        [j * 0.31, -0.031, 0.488],
      ],
      0.012,
      cut,
    );
  closedEyes.visible = false;
  const stops = [
    ["Wave", -0.15, -0.15, 0.43, 8, 1, "Saying hello"],
    ["Coffee", -8.18, 0.13, -2.02, 8, 8, "Brewing coffee"],
    ["Breakfast", -4.22, 1.31, -pi / 2, 7, 5, "Breakfast"],
    ["Work", 1.65, -4.958, pi, 21, 2, "Building an AI product"],
    ["Run", -4.81, 5.27, -pi / 2, 10, 6, "Running"],
    ["Play", 5.97, -2.63, 2.83, 9, 4, "Taking a game break"],
    ["Sleep", -4.19, -4.54, 0, 12, 7, "Asleep"],
    ["Freshen up", -9.18, -5.07, pi, 6, 9, "Getting ready"],
  ];

  const cycle = [0, 7, 1, 2, 3, 4, 5, 3, 6],
    hours = [10, 10.08, 10.35, 10.75, 11.75, 17.5, 18.5, 19.75, 26.5, 34];
  let sleepBlend = 0,
    seat = 0,
    liftLevel = 0,
    chairMoving = false,
    chairIn = 0,
    release = 0,
    dayLabel = "",
    glassTravel = 0;
  const slide = (x, y, v) =>
    paused ? y : x + Math.sign(y - x) * Math.min(Math.abs(y - x), v);
  const curve = (t) => t * t * (3 - 2 * t);
  const thighs = [-1, 1].map((j) =>
    ball(me.body, j * 0.19, 0.453, 0.234, 0.162, 0.127, 0.324, 0x272236),
  );
  const displayClock = () => {
    const k = auto ? step : Math.max(0, cycle.indexOf(next)),
      f = route.length ? 0 : Math.min(0.997, timeHere / stops[action][4]);
    const start = hours[k],
      end = hours[k + 1],
      m = Math.floor(60 * (start + (end - start) * f)) % 1440;
    return (
      String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")
    );
  };
  function posture(dt, work) {
    const lastLift = liftLevel;
    liftLevel = slide(liftLevel, +raised, dt * 0.91);
    const want = work && !raised;
    chairIn = slide(chairIn, want ? 1 : !paused && seat > 0.56 ? chairIn : 0, dt * 1.29);
    seat = slide(seat, want && chairIn > 0.51 ? 1 : 0, dt * 2.35);
    const s = curve(seat),
      c = curve(chairIn),
      v = curve(liftLevel);
    chairMoving =
      lastLift !== liftLevel || (chairIn > 0 && chairIn < 1) || (seat > 0 && seat < 1);
    chair.position.x = -1.34 * (1 - c);
    chair.position.z = 1.57 - 0.195 * c + 0.47 * Math.sin(c * pi);
    chair.rotation.y = 2.61 + (pi - 2.61) * c;
    desktop.position.y = 1.155 + 0.193 * v;
    rail.position.y = desktop.position.y - 1.259;
    if (work || seat > 0) {
      me.body.position.y += 0.235 * s;
      me.body.position.z = -4.958 + 0.035 * s;
    }
    for (let i = 0; i < 2; i++) {
      me.legs[i].position.z = 0.45 * s;
      me.legs[i].position.y = 0.45 - 0.048 * s;
      thighs[i].visible = s > 0.03;
      thighs[i].scale.z = 0.324 * Math.max(0.01, s);
      thighs[i].position.z = 0.234 * s;
    }
    if (chairMoving) dirty = true;
    if (lastLift !== liftLevel && (liftLevel === 0 || liftLevel === 1))
      renderer.shadowMap.needsUpdate = true;
  }

  let step = 0,
    action = 0,
    next = 0,
    timeHere = 0,
    route = [],
    follow = false,
    auto = true,
    raised = false,
    wave = 0;
  let lightsSaved = null;
  const mug = group(me.arms[1], 0, -0.569, 0.127);
  cyl(mug, 0, 0, 0, 0.118, 0.236, cream);
  ring(mug, 0.124, 0, 0, 0.06, 0.018, cream);
  mug.rotation.x = 1.21;
  function ambient(night) {
    if (night && !lightsSaved) {
      lightsSaved = circuits.map((c) => c.visible);
      circuits.forEach((c) => (c.visible = false));
      lightUpdate();
    }
    if (!night && lightsSaved) {
      circuits.forEach((c, i) => (c.visible = lightsSaved[i]));
      lightsSaved = null;
      lightUpdate();
    }
  }
  function status() {
    $("activity").textContent = route.length
      ? "Heading to " + stops[next][0].toLowerCase()
      : stops[action][6];
    $("cycle").textContent = auto ? "Auto" : "Manual";
    $("cycle").setAttribute("aria-pressed", auto);
  }
  const arrivals = ["wave", "brew", "cup", "key", "run", "key", "sleep", "water"];
  function arrive() {
    action = next;
    play(arrivals[action]);
    timeHere = 0;
    route = [];
    let [, x, z, r] = stops[action];
    me.body.position.set(x, 0, z);
    if (paused || action === 0) me.body.rotation.y = r;
    if (action === 0) wave = clock;
    ambient(action === 6);
    latch.material = solid(action === 7 ? 0xff9980 : 0x77ffe3);
    me.body.visible = action !== 7;
    renderer.shadowMap.needsUpdate = true;
    if (follow) go(auto && action === 0 ? 0 : stops[action][5], false, true);
    status();
    dirty = true;
  }
  function send(id, manual = true) {
    if (manual) {
      portraitReturn = false;
      stopTour();
      auto = false;
      follow = false;
    }
    ambient(false);
    latch.material = solid(0x77ffe3);
    me.body.visible = true;
    me.body.rotation.x = 0;
    me.body.position.y = 0;
    release = seat > 0 ? 1.19 : sleepBlend > 0.01 ? 0.84 : 0;
    next = id;
    let p = me.body.position,
      [, x, z] = stops[id];
    route = [];
    const walk = (x, z) => route.push([x, z]);
    if (p.z > 3.49 && p.x < -2.35) {
      walk(p.x, 3.58);
      walk(-2.42, 3.58);
      walk(-2.42, -1.49);
    } else {
      if (p.z < -3.9 && p.x > 1 && p.x < 2) walk(1.65, -2.47);
      if (p.x > 4.68) {
        walk(4.04, -2.55);
        walk(4.04, -1.49);
      } else walk(p.x, -1.49);
    }
    if (id === 4) {
      walk(-2.42, -1.49);
      walk(-2.42, 3.58);
      walk(-4.81, 3.58);
    } else if (id === 5) {
      walk(4.04, -1.49);
      walk(4.04, -2.55);
    } else walk(x, -1.49);
    walk(x, z);
    if (manual || follow) go(0, false, true);
    if (paused) {
      release = 0;
      arrive();
      pose(0);
      if (manual) go(stops[id][5], true, true);
    }
    status();
    dirty = true;
  }
  function pose(dt) {
    let b = me.body,
      p = b.position;
    if (route.length && (release > 0 || seat > 0.01)) {
      release = Math.max(0, release - dt);
    } else if (route.length) {
      const [x, z] = route[0],
        dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz),
        l = dt * 3.15;
      if (d <= l + 0.001) {
        p.set(x, 0, z);
        route.shift();
        if (!route.length) arrive();
      } else {
        p.x += (dx * l) / d;
        p.z += (dz * l) / d;
        let turn = Math.atan2(dx, dz) - b.rotation.y;
        b.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 11));
      }
    } else {
      timeHere += dt;
      if (auto && timeHere >= stops[action][4]) {
        step = (step + 1) % cycle.length;
        send(cycle[step], false);
      }
    }
    const a = route.length ? -1 : action,
      run = a === 4,
      walk = a === -1,
      work = a === 3,
      asleep = a === 6;
    if (!walk) {
      let turn = stops[action][3] - b.rotation.y;
      b.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) *
        (paused ? 1 : 1 - Math.exp(-10 * dt));
    }
    const stride =
        (walk && release <= 0 && seat <= 0.01) || run
          ? Math.sin(clock * (run ? 13 : 9.5))
          : 0,
      breath = Math.sin(clock * 2.5);
    sleepBlend = slide(sleepBlend, +asleep, dt * 1.2);
    let tuck = curve(sleepBlend);
    b.rotation.x = (-pi / 2) * tuck;
    duvet.visible = tuck > 0.01;
    duvet.scale.y = 0.48 + 0.52 * tuck;
    sleepNote.visible = tuck > 0.92;
    sleepNote.position.y = 2.4 + breath * 0.097;
    p.y = asleep || tuck > 0 ? 0.86 + 0.535 * tuck : run ? 0.34 : 0;
    p.y += Math.abs(stride) * (run ? 0.099 : 0.045);
    posture(dt, work);
    let nearDoor = Math.hypot(p.x + 9.22, p.z + 3.17) < 1.45;
    glassTravel = slide(glassTravel, nearDoor && walk ? 1 : 0, dt * 3.9);
    slider.position.x = curve(glassTravel) * 1.97;
    me.head.rotation.y = asleep ? 0.13 : Math.sin(clock * 0.86) * 0.125;
    me.head.rotation.z = Math.cos(clock * 1.23) * 0.033;
    me.head.rotation.x = work
      ? 0.14 + 0.045 * Math.sin(clock * 2.6)
      : asleep
        ? -0.04
        : a === 1
          ? 0.131
          : 0;
    me.head.position.y = 1.603 + breath * 0.012;
    me.head.rotation.z += stride * 0.047;
    for (const eye of me.eyes) {
      eye.scale.y = asleep
        ? 0.048
        : 1 - 0.94 * Math.exp(-Math.pow(((clock % 4.07) - 3.865) / 0.072, 2));
      eye.visible = !asleep;
    }
    closedEyes.visible = asleep;
    const cheer = work && timeHere > 10 && timeHere < 11.42;
    // Use the same phase as the legs and hands, even on slower renderers.
    if (dt > 0) {
      const crossed = (rate, phase = 0) =>
        Math.floor(clock * rate + phase) !== Math.floor((clock - dt) * rate + phase);
      if (stride && crossed((run ? 13 : 9.5) / pi)) play(run ? "run" : "step");
      if (cheer && timeHere - dt <= 10) play("cheer");
      if (work && !cheer && crossed(14 / pi, 0.5))
        play("key", 0.55 + Math.random() * 0.45);
      if (a === 1 && timeHere > 0.5 && timeHere < 5 && crossed(4)) play("drip");
      if (a === 1 && timeHere >= 5 && timeHere - dt < 5) play("cup");
      if (a === 7 && timeHere < 4 && crossed(1.6)) play("water");
      if (a === 5 && crossed(1.2)) play("key");
    }
    if (cheer) {
      me.head.rotation.x = -0.13;
      p.y += 0.138 * Math.abs(Math.sin((timeHere - 10) * pi * 1.4));
    }
    let t = clock - wave;
    for (let i = 0; i < 2; i++) {
      let sign = i ? 1 : -1;
      me.legs[i].visible = !asleep;
      me.legs[i].rotation.x = stride * sign * (run ? 0.83 : 0.59);
      let arm = me.arms[i];
      arm.rotation.x = -stride * sign * 0.63;
      arm.rotation.z = sign * 0.19;

      arm.scale.y = 1;
      if (a === 5 || a === 7)
        arm.rotation.x = -1.48 + 0.13 * Math.sin(clock * 12 + i * pi);
      if (work) {
        const typing =
          Math.sin(clock * 14 + i * 2.73) * 0.026 + 0.009 * Math.sin(clock * 24 + i);
        const up = desktop.position.y + 0.154 - p.y - 0.987 + typing;
        arm.rotation.z = 0;
        arm.rotation.x = -pi / 2 - Math.atan2(up, 0.689);
        arm.scale.y = Math.hypot(up, 0.689) / 0.526;
        arm.position.x = sign * (0.234 + 0.046 * Math.cos(clock * 3 + i));
        me.head.rotation.y *= 0.48;
      } else arm.position.x = 0.374 * sign;

      if (cheer) {
        let e = Math.sin(((timeHere - 10) * pi) / 1.42);
        arm.rotation.z = sign * 2.31 * e;
        arm.rotation.x *= 1 - e;
        arm.scale.y += (1 - arm.scale.y) * e;
      }
      if (i && a === 0 && t < 2)
        arm.rotation.z +=
          Math.max(0, Math.min(1, t * 4, (2 - t) * 4)) * (1.93 + 0.27 * Math.sin(t * 13));
      if (i && (a === 1 || a === 2)) arm.rotation.x = -1.21 - 0.35 * Math.sin(clock * 2);
    }
    mug.visible = a === 2;
    steam.visible = a === 1;
    steam.children.forEach((s, i) => {
      let v = (clock * 0.65 + i / 3) % 1;
      s.position.set(0.07 * Math.sin(v * 6), v * 0.82, 0);
      s.material.opacity = 0.46 * (1 - v);
    });
    lid.rotation.x +=
      ((asleep ? 1.55 : -0.24) - lid.rotation.x) * (paused ? 1 : 1 - Math.exp(-dt * 5));
    let sim = displayClock();
    if (sim !== dayLabel) {
      dayLabel = sim;
      $("simtime").textContent = sim + " PKT · simulation";
    }

    bots.forEach(({ b, y }, j) => {
      b.position.y = y + 0.023 * (1 + Math.cos(2.8 * clock + j));
      b.rotation.y = 0.24 + 0.28 * Math.sin(clock * 0.95 + j);
      b.rotation.z = 0.072 * Math.sin(clock * 2 + j);
    });
    guest.head.rotation.z = 0.09 * Math.cos(clock * 1.44);
    earth.rotation.y = -2.18 + 0.78 * Math.sin(clock * 0.28);
    pulses.forEach(([path, dot], i) =>
      dot.position.copy(path.getPoint((clock * 0.29 + i * 0.17) % 1)),
    );
    advanceBall(dt);
  }

  const shots = [
    ["Studio", 0, 1.68, 0, 0.425, 0.55, 26.8, 18.55],
    ["Mini me", -0.15, 1.25, -0.15, 0.43, 0.125, 2.6, 2.9],
    ["Workspace", 1.53, 1.55, -5.26, 0.966, 0.281, 5.3, 4.04],
    ["AI companions", 1.53, 1.65, -5.98, 0.163, 0.113, 4.62, 2.53],
    ["Play area", 7.31, 1.67, -4.11, 0.28, 0.46, 6.9, 6.1],
    ["Breakfast", -5.99, 1, 1.52, 0.43, 0.47, 5.69, 4.73],
    ["Gym", -4.6, 1.23, 5.29, 0.6, 0.48, 5.78, 4.43],
    ["Bedroom", -4.17, 1.71, -5.3, 0.16, 0.46, 4.89, 5.21],
    ["Coffee station", -9.39, 1.76, 0.68, 0.934, 0.344, 6.16, 5.14],
    ["Washroom", -8.25, 1.73, -5.33, 0.13, 0.39, 4.87, 5.58],
    ["Experience", 5.46, 1.67, 4.52, 0.14, 0.21, 4.5, 4.43],
    ["Portrait", -0.15, 1.61, -0.15, 0.42, 0.085, 1.88, 1.82],
    ["Basketball", 0.35, 0.94, 4.69, 0.185, 0.55, 7.21, 6.04],
  ];
  let portraitReturn = false;
  let paused = reduced.matches,
    current = 0,
    target,
    state,
    clock = 0,
    last = 0,
    aspect = 1,
    labels = true,
    running = true,
    detail = lite ? 1 : 1.55,
    lag = 0;
  function go(id, instant = false, keep = false) {
    if (!keep) follow = false;
    if ((id === 1 || id === 11) && current !== 1 && current !== 11) portraitReturn = auto;
    if (id !== 1 && id !== 11 && portraitReturn) {
      auto = true;
      step = 0;
      timeHere = 0;
      portraitReturn = false;
      status();
    }
    current = id;
    target = shots[id].slice(1, 7);
    target[5] = Math.max(target[5], aspect * shots[id][7]);
    if (id === 0 && aspect < 0.96) {
      target[3] = 0.22;
      target[4] = 0.655;
      target[5] = 25.13;
    }
    if (id === 1 || id === 11) {
      if (action !== 0 || route.length) {
        next = 0;
        auto = false;
        seat = chairIn = sleepBlend = release = 0;
        arrive();
        pose(0);
      }
      auto = false;
      status();
      wave = clock;
    }
    if (id === 3) target[1] += raised ? 0.089 : -0.104;
    if (instant || paused) state = target.slice();
    dirty = true;
    tray();
  }
  function resize() {
    let w = gl.clientWidth,
      h = gl.clientHeight;
    aspect = w / h;
    let d = Math.min(
      devicePixelRatio,
      detail,
      (lite ? 900 : 1660) / w,
      (lite ? 730 : 1180) / h,
    );
    renderer.setSize(Math.round(w * d), Math.round(h * d), false);
    go(current, true, true);
  }
  const pins = [
    ["Freshen up", -8.63, 3.47, -5.6, 9],
    ["Sleep", -4.18, 2.03, -4.57, 7],
    ["Workspace", 1.54, 3.49, -6.46, 2],
    ["Play", 7.47, 2.97, -6.13, 4],
    ["Coffee", -8.97, 2.46, 1.11, 8],
    ["Gym", -4.77, 1.64, 5.27, 6],
    ["Experience", 5.49, 3.51, 4.52, 10],
    ["Toss", -0.37, 1.34, 4.25, 12],
    ["Mini me", 0, 2.83, 0, 1],
  ].map(([name, x, y, z, id]) => {
    let el = document.createElement("button");
    el.className = "hot";
    el.textContent = name;
    el.setAttribute("aria-label", name);
    el.onclick = () => {
      stopTour();
      if (id === 12) {
        throwBall();
      } else if (id === 4) playGame();
      else if (id === 10) openAtlas();
      else go(id);
    };
    $("pins").append(el);
    return { el, pos: V(x, y, z), id };
  });
  const projected = V(0, 0, 0);
  function positionPins() {
    let w = gl.clientWidth,
      h = gl.clientHeight,
      used = [];
    for (let { el, pos, id } of pins) {
      if (!labels || current !== 0 || (w < 600 && [1, 7, 9, 12].includes(id))) {
        el.hidden = true;
        continue;
      }
      if (id === 1) {
        if (!me.body.visible || action !== 0 || route.length) {
          el.hidden = true;
          continue;
        }
        pos.copy(me.body.position);
        pos.y += 2.92;
      }
      if (id === 12) pos.copy(puck.position).y += 0.93;
      let v = projected.copy(pos).project(cam),
        x = ((1 + v.x) * w) / 2,
        y = ((1 - v.y) * h) / 2;
      el.hidden =
        y < 69 ||
        y > h - 65 ||
        x < 35 ||
        x > w - 35 ||
        used.some(([a, b]) => Math.abs(a - x) < 46 && Math.abs(b - y) < 46);
      if (el.hidden) continue;
      used.push([x, y]);
      el.style.left = x + "px";
      el.style.top = y + "px";
    }
  }
  function render() {
    let [x, y, z, a, b, w] = state,
      t = V(x, y, z);
    if (current === 12) {
      t.x = puck.position.x;
      t.z = puck.position.z;
      t.y = Math.max(0.88, puck.position.y * 0.72);
    }
    cam.position
      .copy(t)
      .addScaledVector(
        V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)),
        35,
      );
    cam.lookAt(t);
    dining.visible = !(current === 8 && w < 11);
    kitchen.visible = !(current === 9 && w < 11);

    cam.near =
      current === 3 && w < 10
        ? 34.15
        : (current === 11 || current === 1) && w < 9
          ? 33.73
          : w < 10
            ? 30.86
            : 0.1;
    cam.left = -w / 2;
    cam.right = w / 2;
    cam.top = w / 2 / aspect;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    positionPins();
  }
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (
      document.hidden ||
      document.querySelector("dialog[open]") ||
      now - last < (lite ? 40 : 31)
    )
      return;
    const elapsed = now - last,
      dt = Math.min(0.082, elapsed / 1000);
    last = now;
    if (!paused) {
      clock += dt;
      pose(dt);
    } else if (speed.lengthSq() > 0 || rippleAge < 1) {
      advanceBall(dt);
      dirty = true;
    }
    let moving = false;
    for (let i = 0; i < 6; i++)
      if (Math.abs(target[i] - state[i]) > 0.0002) {
        state[i] += (target[i] - state[i]) * (paused ? 1 : 1 - Math.exp(-dt * 6.5));
        moving = true;
      }
    if (paused && !dirty && !moving) return;
    render();
    dirty = false;
    if (elapsed > 74 && elapsed < 320 && detail > 0.72) {
      if (++lag > 19) {
        detail *= 0.8;
        lag = 0;
        let w = gl.clientWidth,
          h = gl.clientHeight;
        renderer.setSize(
          Math.min(gl.width, Math.round(w * detail)),
          Math.min(gl.height, Math.round(h * detail)),
          false,
        );
      }
    } else lag = Math.max(lag - 1, 0);
  }
  const lightNames = [
    "Desk neon",
    "Media wall",
    "Bedside",
    "Room edges",
    "Kitchen",
    "Mirror",
  ];

  function lightUpdate() {
    const allOff = !circuits.some((c) => c.visible);
    hemi.intensity = allOff ? 0.46 : 1.05;
    sun.intensity = allOff ? 0.26 : 1.64;
    fillLight.intensity = allOff ? 0.38 : 1.6;
    if (portrait) portrait.visible = !allOff;
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
  }
  function toggle(i) {
    let c = circuits[i];
    c.visible = !c.visible;
    play("switch");
    lightUpdate();
    $("notice").textContent = lightNames[i] + (c.visible ? " on" : " off");
    tray();
  }
  function master(value) {
    play("switch");
    circuits.forEach((c) => (c.visible = value));
    lightUpdate();
    tray();
    $("notice").textContent = value ? "All lights on" : "All lights off";
  }
  function lights() {
    show(
      "Studio lights",
      '<div class="row"><button id="allOn" class="primary">All on</button><button id="allOff">All off</button></div><p>Control all six circuits or adjust a single zone.</p><div id="places">' +
        choices(
          lightNames.map((s, i) => s + " · " + (circuits[i].visible ? "On" : "Off")),
        ) +
        "</div>",
    );
    $("allOn").onclick = () => {
      master(true);
      lights();
    };
    $("allOff").onclick = () => {
      master(false);
      lights();
    };
    actions((i) => {
      toggle(i);
      lights();
    });
  }
  function deskLift() {
    raised = !raised;
    play(raised ? "lift" : "lower");
    if (action !== 3 || route.length) {
      send(3);
      follow = true;
    } else {
      auto = false;
      follow = false;
      status();
    }
    if (paused) pose(0);
    renderer.shadowMap.needsUpdate = true;
    tray();
    dirty = true;
  }

  function button(txt, fn) {
    let el = document.createElement("button");
    el.textContent = txt;
    el.onclick = fn;
    return el;
  }
  const context = $("context");
  function tray() {
    context.replaceChildren();
    onFocus(current !== 0);
    if (current === 0) return;
    let buttons = [],
      light = { 2: 0, 4: 1, 7: 2, 8: 4, 9: 5 }[current];
    if (light != null)
      buttons.push(
        button(circuits[light].visible ? "Light off" : "Light on", () => toggle(light)),
      );
    const act = [null, 0, 3, null, 5, 2, 4, 6, 1, 7][current];
    if (act != null && current !== 1 && current !== 2)
      buttons.push(
        button(stops[act][0], () => {
          send(act);
          follow = true;
        }),
      );
    if (current === 1 || current === 11)
      buttons.push(
        button(current === 1 ? "Portrait" : "Full figure", () =>
          go(current === 1 ? 11 : 1),
        ),
        button(model.wearingKnit ? "Try hoodie" : "Try sweater", () => {
          wear(!model.wearingKnit);
          dirty = true;
          tray();
        }),
        button("Wave", () => {
          play("wave");
          wave = clock;
          paused = false;
          pause();
        }),
      );
    if (current === 2 && (action !== 3 || route.length))
      buttons.push(
        button("Work", () => {
          send(3);
          follow = true;
        }),
      );
    if (current === 2)
      buttons.push(
        button(raised ? "Lower desk" : "Raise desk", deskLift),
        button("AI team", () => go(3)),
      );
    if (current === 3) buttons.push(button("Meet the bots", () => $("guides").click()));
    if (current === 4) buttons.push(button("Start game", playGame));
    if (current === 10) buttons.push(button("Experience", () => openAtlas()));
    if (current === 12)
      buttons.push(
        button("Toss ball", () => throwBall(Math.random() * 8 - 4, -5)),
        button("Return ball", recall),
      );
    buttons.push(button("Room view", () => $("reset").click()));
    context.append(...buttons);
  }
  function menu() {
    show(
      "A day in the studio",
      '<p>Pick an action to take over. The simulated day runs from 10 AM until around 2–3 AM in Islamabad. Open Experience for live local clocks.</p><div id="places">' +
        choices(stops.map((s) => s[0])) +
        '</div><button id="resumeDay" class="primary">Resume auto</button><button id="watch">Follow routine</button><button id="clothes">' +
        (model.wearingKnit ? "Try hoodie" : "Try sweater") +
        "</button>",
    );
    actions((i) => {
      modal.close();
      send(i);
      follow = true;
    });
    $("resumeDay").onclick = () => {
      modal.close();
      resumeDay(false);
    };
    $("watch").onclick = () => {
      modal.close();
      resumeDay(true);
    };
    $("clothes").onclick = () => {
      modal.close();
      wear(!model.wearingKnit);
      dirty = true;
      tray();
    };
  }
  function resumeDay(track) {
    stopTour();
    auto = true;
    follow = track;
    paused = false;
    pause();
    step = Math.max(0, cycle.indexOf(next));
    timeHere = 0;
    go(track && !route.length && action !== 0 ? stops[action][5] : 0, false, true);
    status();
  }
  function pause() {
    onPause(paused);
    dirty = true;
  }
  $("motion").onclick = () => {
    stopTour();
    paused = !paused;
    pause();
  };
  $("cycle").onclick = () => {
    if (paused) {
      resumeDay(false);
      return;
    }
    if (auto) {
      auto = false;
      follow = false;
      status();
    } else resumeDay(false);
  };
  $("map").onclick = () => {
    show(
      "Studio map",
      '<div id="places">' +
        choices(shots.map((s) => s[0])) +
        "</div><p>Drag to turn the camera. Tap the character to talk, a lamp to switch it off or the ball to toss it.</p>",
    );
    actions((i) => {
      if (i === 10) {
        openAtlas();
        return;
      }
      modal.close();
      go(i);
    });
  };
  $("actions").onclick = menu;
  $("lights").onclick = lights;
  $("profile").onclick = () => {
    stopTour();
    go(11);
  };
  $("reset").onclick = () => {
    stopTour();
    go(0);
  };
  $("hints").onclick = () => {
    labels = !labels;
    dirty = true;
    $("hints").setAttribute("aria-pressed", labels);
  };
  $("hints").setAttribute("aria-pressed", true);

  $("visit").onclick = () => {
    stopTour();
    guest.body.visible = !guest.body.visible;
    $("visit").textContent = guest.body.visible ? "Leave" : "Join in";
    go(0);
  };
  $("tour").onclick = () => {
    if (tour) {
      stopTour();
      return;
    }
    let order = [2, 3, 10, 4, 8, 5, 6, 7, 9, 0];
    go(order.shift());
    $("tour").textContent = "Stop tour";
    tour = setInterval(() => {
      if (document.querySelector("dialog[open]")) return;
      go(order.shift());
      if (!order.length) stopTour();
    }, 3200);
  };
  const hands = new Map();
  let tap = null;
  function distance() {
    let [a, b] = Array.from(hands.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function zoom(f) {
    stopTour();
    target[5] = T.MathUtils.clamp(target[5] * f, 1.55, 44);
    dirty = true;
  }
  function rayAt(e) {
    let r = gl.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - r.left)) / r.width - 1,
        y: 1 - (2 * (e.clientY - r.top)) / r.height,
      },
      cam,
    );
    return ray;
  }
  function query(e) {
    return rayAt(e)
      .intersectObjects(world.children, true)
      .find((h) => {
        for (let o = h.object; o; o = o.parent) if (!o.visible) return false;
        return (
          h.object.isMesh && h.object.material.depthWrite && h.object.geometry !== geos.pl
        );
      });
  }
  let grab = null;
  gl.onpointerdown = (e) => {
    stopTour();
    gl.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tap = hands.size === 1 ? [e.clientX, e.clientY] : null;
    if (tap && query(e)?.object.parent === puck) grab = tap.slice();
    else grab = null;
  };
  gl.onpointermove = (e) => {
    let v = hands.get(e.pointerId);
    if (!v) return;
    let a = hands.size === 2 ? distance() : 0;
    let dx = e.clientX - v.x,
      dy = e.clientY - v.y;
    v.x = e.clientX;
    v.y = e.clientY;
    if (grab) return;
    if (a) {
      zoom(a / Math.max(1, distance()));
      return;
    }
    if (tap && Math.hypot(v.x - tap[0], v.y - tap[1]) > 5) tap = null;
    target[3] = T.MathUtils.clamp(
      target[3] - dx * 0.006,
      current === 11 ? -0.91 : -0.12,
      current === 11 ? 1.83 : 1.53,
    );
    target[4] = T.MathUtils.clamp(target[4] + dy * 0.006, 0.05, 1.39);
    dirty = true;
  };
  gl.onpointercancel = (e) => {
    hands.delete(e.pointerId);
    grab = tap = null;
  };
  gl.onpointerup = (e) => {
    hands.delete(e.pointerId);
    if (grab) {
      let dx = e.clientX - grab[0],
        dz = e.clientY - grab[1];
      grab = tap = null;
      if (Math.hypot(dx, dz) < 6) throwBall();
      else {
        let v = V(dx, 0, dz)
          .applyAxisAngle(V(0, 1, 0), state[3])
          .normalize()
          .multiplyScalar(Math.min(12, 3 + Math.hypot(dx, dz) * 0.055));
        throwBall(v.x, v.z, Math.min(8, 3 + Math.hypot(dx, dz) * 0.024));
      }
      return;
    }
    if (!tap) return;
    tap = null;
    let hit = query(e);
    if (!hit) return;
    play("tap");
    for (let o = hit.object; o; o = o.parent) {
      if (o === chair) {
        if (current === 2) deskLift();
        else go(2);
        return;
      }
      if (o === me.body) {
        panel("chat");
        return;
      }
      if (o === guest.body) {
        menu();
        return;
      }
      let j = bots.findIndex((a) => a.b === o);
      if (j !== -1) {
        panel("chat", j);
        return;
      }
      if (circuits.includes(o)) {
        toggle(circuits.indexOf(o));
        return;
      }
      if (o === bathDoor) {
        go(9);
        return;
      }
      if (o === tv) {
        playGame();
        return;
      }
      if (o === atlas) {
        openAtlas();
        return;
      }
      if (o === espresso) {
        send(1);
        follow = true;
        return;
      }
      if (
        o === lounge &&
        hit.point.y > 1.75 &&
        hit.point.x > 8.92 &&
        hit.point.z > -3.5
      ) {
        toggle(1);
        return;
      }
      if (o === bath && hit.point.y > 1.58 && hit.point.x < -8.45) {
        toggle(5);
        return;
      }
      if (o === bedroom && hit.point.y > 0.91 && hit.point.x > -3.15) {
        toggle(2);
        return;
      }
      for (let [obj, id] of [
        [desk, 2],
        [lounge, 4],
        [dining, 5],
        [gym, 6],
        [bedroom, 7],
        [kitchen, 8],
        [bath, 9],
      ])
        if (o === obj) {
          if (current === id && id === 2) deskLift();
          else go(id);
          return;
        }
    }
  };
  gl.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(e.deltaY * 0.001));
  };
  $("plus").onclick = () => zoom(0.8);
  $("minus").onclick = () => zoom(1.25);

  const observer = new ResizeObserver(resize);
  const lost = () => {
    running = false;
    stopTour();
    failed();
  };
  function destroy() {
    running = false;
    controller.abort();
    cancelAnimationFrame(raf);
    stopTour();
    observer.disconnect();
    context.replaceChildren();
    $("pins").replaceChildren();
    for (const el of [gl, ...root.querySelectorAll(".sim button,#close")]) {
      el.onclick = null;
    }
    gl.onpointerdown =
      gl.onpointermove =
      gl.onpointerup =
      gl.onpointercancel =
      gl.onwheel =
        null;
    $("content").onclick = null;
    disposeScene(scene);
    sun.shadow.dispose();
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }
  gl.addEventListener("webglcontextlost", lost, { signal: controller.signal });
  try {
    $("visit").textContent = "Join in";
    pause();
    resize();
    status();
    pose(0);
    render();
    observer.observe(gl);
    raf = requestAnimationFrame(frame);
  } catch (e) {
    destroy();
    throw e;
  }
  return destroy;
}
