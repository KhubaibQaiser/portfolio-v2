import * as T from "three";
import { PortfolioEvents } from "../../lib/analytics/events";
import { createFrameSample } from "./quality";
import { deskSession } from "./collaboration";
import { rim } from "./hoop";
import { arcHeight, shotVelocity } from "./physics";
import { createWorld } from "./world";
import { disposeScene } from "./dispose";

// All listeners & GPU resources belong to this one mounted studio.
export async function mount(
  root,
  {
    signal,
    locations,
    open,
    play: feedback,
    stopPour,
    rate,
    failed,
    lite,
    onFocus,
    onPause,
    track,
  },
) {
  const interact = (action, target, enabled) =>
    track(PortfolioEvents.studioInteraction, { action, target, enabled });
  const play = (...args) => {
    if (!root.hidden) feedback(...args);
  };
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
    cream,
    world,
    scene,
    cam,
    me,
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
    cup,
    deskCup,
    kitchen,
    atlas,
    bedroom,
    desk,
    lounge,
    tv,
    picture,
    pad,
    television,
    treadmill,
    consolePod,
    espresso,
    bath,
    bathDoor,
    gym,
    puck,
    stand,
    hoops,
    dining,
    diningSeat,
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
    returnIn = current === 5 ? 2.35 : 0;
  }
  let reboundDelay = 0,
    returnIn = 0;
  const score = document.createElement("output");
  score.className = "mint";
  const updateScore = () => (score.textContent = "Baskets · " + hoops.points);
  updateScore();
  function returnBall() {
    returnIn = 0;
    recall();
  }
  function advanceBall(dt) {
    if (grab) return;
    const points = hoops.points;
    const impact = bounce(dt, chairMoving, glassTravel);
    if (hoops.points !== points) {
      updateScore();
      track(PortfolioEvents.basketballScored, { score: hoops.points });
      play("win", 0.56);
      if (current === 0) $("notice").textContent = "Basket! · Score " + hoops.points;
    }
    if (returnIn > 0 && (returnIn -= dt) <= 0) returnBall();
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

  // Label, position, facing, duration, camera, activity and arrival sound.
  const runner = gym.localToWorld(V(-0.18, 0, 0)),
    consolePoint = gym.localToWorld(V(-1.37, 1.64, 0));
  const stops = {
    wave: ["Wave", -0.15, -0.15, 0.43, 8, 1, "Saying hello", "wave"],
    coffee: ["Coffee", 7.58, -4.9, pi, 6, 8, "Brewing coffee", "brew"],
    sip: [
      "Coffee break",
      diningSeat.x - 0.81,
      diningSeat.z,
      0,
      6.4,
      12,
      "Sipping coffee",
      "tap",
    ],
    work: ["Work", 1.65, -4.958, pi, 21, 2, "Building an AI product", "key"],
    run: ["Run", runner.x, runner.z, gym.rotation.y + 1.5 * pi, 10, 6, "Running", "run"],
    play: ["Play", -6.2, 1.18, 2.48 + pi / 2, 13, 4, "Taking a game break", "key"],
    sleep: ["Sleep", -4.19, -4.54, 0, 12, 7, "Asleep", "sleep"],
    wash: ["Freshen up", -9.18, -5.07, pi, 6, 9, "Getting ready", "water"],
  };
  const actionsByName = Object.keys(stops).filter((key) => key !== "sip");
  const cycle = ["wave", "wash", "coffee", "sip", "work", "run", "play", "work", "sleep"],
    hours = [10, 10.08, 10.35, 10.56, 10.75, 17.5, 18.5, 19.75, 26.5, 34];
  let cafeBlend = 0,
    sofaBlend = 0,
    sleepBlend = 0,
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
  const ease = (t) => curve(T.MathUtils.clamp(t, 0, 1));
  const thighs = [-1, 1].map((j) =>
    ball(me.body, j * 0.19, 0.453, 0.234, 0.162, 0.127, 0.324, 0x272236),
  );
  const displayClock = () => {
    const k = step,
      f = route.length ? 0 : Math.min(0.997, timeHere / stops[action][4]);
    const start = hours[k],
      end = hours[k + 1],
      m = Math.floor(60 * (start + (end - start) * f)) % 1440;
    return (
      String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")
    );
  };
  function posture(dt, work, sofa) {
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
    const seated = Math.max(s, sofa);
    for (let i = 0; i < 2; i++) {
      me.legs[i].position.z = 0.45 * seated;
      me.legs[i].position.y = 0.45 - 0.048 * seated;
      thighs[i].visible = seated > 0.03;
      thighs[i].scale.z = 0.324 * Math.max(0.01, seated);
      thighs[i].position.z = 0.234 * seated;
    }
    if (chairMoving) dirty = true;
    if (lastLift !== liftLevel && (liftLevel === 0 || liftLevel === 1))
      renderer.shadowMap.needsUpdate = true;
  }

  const session = deskSession(model, $("desk-session"));
  let nextBot = 0;
  let step = 0,
    action = "wave",
    next = "wave",
    timeHere = 0,
    route = [],
    follow = false,
    requested = false,
    inspecting = false,
    raised = false,
    wave = 0;
  let lightsSaved = null;
  const mug = group(me.body);
  const pickupRotation = new T.Quaternion();
  const down = V(0, -1, 0),
    reach = V(),
    brewPoint = cup.localToWorld(V(0, 0.136, 0)),
    pickup = V();
  cyl(mug, 0, 0, 0, 0.118, 0.236, cream);
  ring(mug, 0.124, 0, 0, 0.06, 0.018, cream);
  cyl(mug, 0, 0.113, 0, 0.111, 0.008, 0x592f20);
  function ambient(night) {
    if (night && !lightsSaved) {
      picture.visible = false;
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
  const actionStatus = $("action-status");
  function describeAction() {
    if (!requested) return;
    const label = route.length
      ? "Heading to " + stops[next][0].toLowerCase()
      : stops[action][6] + " · " + Math.ceil(stops[action][4] - timeHere) + "s";
    if (actionStatus.textContent !== label) actionStatus.textContent = label;
  }
  function status() {
    $("activity").textContent = route.length
      ? "Heading to " + stops[next][0].toLowerCase()
      : stops[action][6];
    $("cycle").textContent = requested ? "End action" : "Next activity";
    actionStatus.hidden = $("end-action").hidden = !requested;
    describeAction();
  }
  function arrive() {
    action = next;
    if (action === "play") setTV(true);
    if (action === "work") {
      session.begin(clock, nextBot);
      nextBot = (nextBot + 2) % bots.length;
    }
    if (action !== "play") {
      pad.position.copy(padHome);
      pad.scale.setScalar(1);
      pad.rotation.set(0, lounge.rotation.y, 0);
    }
    if (action !== "coffee" && action !== "play") play(stops[action][7]);
    timeHere = 0;
    route = [];
    let [, x, z, r] = stops[action];
    me.body.position.set(x, 0, z);
    if (paused || action === "wave") me.body.rotation.y = r;
    if (action === "wave") wave = clock;
    ambient(action === "sleep");
    latch.material = solid(action === "wash" ? 0xff9980 : 0x77ffe3);
    me.body.visible = action !== "wash";
    renderer.shadowMap.needsUpdate = true;
    if (follow)
      moveCamera(!requested && action === "wave" ? 0 : stops[action][5], false, true);
    else if (current) tray();
    status();
    dirty = true;
  }
  function send(id, source = "visitor") {
    stopPour();
    if (action === "play" && !route.length) setTV(false);
    inspecting = false;
    if (source !== "routine") {
      if (source === "visitor") interact("character", id);
      stopTour();
      requested = true;
      step = cycle.indexOf(id);
      follow = true;
    }
    ambient(false);
    latch.material = solid(0x77ffe3);
    me.body.visible = true;
    me.body.rotation.x = 0;
    me.body.position.y = 0;
    release =
      cafeBlend > 0
        ? 1.22
        : sofaBlend > 0
          ? 1.55
          : seat > 0
            ? 1.19
            : sleepBlend > 0.01
              ? 0.84
              : 0;
    next = id;
    let p = me.body.position,
      [, x, z] = stops[id];
    // The aisle runs behind the sofa, clear of the bed and the treadmill.
    // Enter the sofa from beside the table and the treadmill from the side.
    route = [];
    const walk = (x, z) => route.push([x, z]);
    const aisle = -2.46;
    if ((sofaBlend > 0 || p.x < -5) && p.z > aisle) walk(-5.83, aisle);
    else if (p.z > 3 && p.x > 0) {
      walk(2.95, p.z);
      walk(2.95, 2.5);
    } else if (cafeBlend > 0 || (p.x > 5 && p.z > -2.6))
      walk(stops.sip[1] - 0.53, diningSeat.z - 0.64);
    else if (p.z < -3.9 && p.x > 6.7) walk(6.28, -3.72);
    else if (p.z < aisle || p.x < -2.4) walk(p.x, aisle);
    if (p.x < -2.4 && (id === "wave" || id === "work" || id === "coffee" || id === "run"))
      walk(-2.35, aisle);
    if ((id === "play" || id === "sleep" || id === "wash") && p.x > -2.4)
      walk(-2.35, aisle);
    if (id === "run") {
      walk(2.95, 2.82);
      walk(2.95, z);
    } else if (id === "coffee") walk(6.28, -3.72);
    else if (id === "sip") walk(stops.sip[1], diningSeat.z - 0.82);
    else if (id === "play") walk(-5.83, aisle);
    else if (id === "work") walk(x, -3.1);
    else if (id !== "wave") walk(x, aisle);
    walk(x, z);
    if (follow) moveCamera(0, false, true);
    if (paused) {
      release = cafeBlend = sofaBlend = 0;
      arrive();
      pose(0);
    }
    status();
    dirty = true;
  }
  // A visitor jumps to a timed stop on the same clock as the daily routine.
  // Keep following the coffee sequence through the first sip and return to work.
  function advanceRoutine(skip = false) {
    const continueCoffee = !skip && (next === "coffee" || next === "sip");
    if (requested && !continueCoffee) {
      requested = false;
      if (follow) moveCamera(0);
    }
    // Skipping a brew also skips the sip, as there's no cup to carry.
    step = (step + (skip && next === "coffee" ? 2 : 1)) % cycle.length;
    send(cycle[step], "routine");
  }
  function endAction() {
    interact(requested ? "end_action" : "skip", next);
    stopTour();
    moveCamera(0);
    advanceRoutine(true);
  }
  const padHome = pad.position.clone();
  const held = V();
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
      const second = Math.floor(timeHere);
      timeHere += dt;
      if (!inspecting && timeHere >= stops[action][4]) advanceRoutine();
      else if (Math.floor(timeHere) !== second) describeAction();
    }
    const a = route.length ? "walk" : action,
      run = a === "run",
      walk = a === "walk",
      sipping = a === "sip",
      lifting = a === "coffee" && timeHere >= 5,
      carrying =
        lifting ||
        sipping ||
        (walk &&
          ((action === "coffee" && next === "sip") ||
            (action === "sip" && next === "work"))),
      gaming = a === "play",
      work = a === "work",
      asleep = a === "sleep";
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
    // Pick the controller up at the table, step back and sit. Reverse on exit.
    const returning = sofaBlend > 0;
    sofaBlend = slide(sofaBlend, +gaming, dt / 1.5);
    const grip = curve(Math.min(1, sofaBlend * 4));
    const sofa = curve(Math.max(0, (sofaBlend - 0.65) / 0.35));
    if (gaming || returning) {
      const back = curve(Math.max(0, Math.min(1, (sofaBlend - 0.25) / 0.47)));
      p.x = stops.play[1] + 1.73 * back;
      p.y += 0.306 * sofa;
      b.rotation.y = stops.play[3] + 0.54 * back;
      b.rotation.x = 0.25 * Math.sin(grip * pi);
      held
        .set(0, 0.94 + Math.sin(clock * 9) * 0.016, 0.655)
        .applyEuler(b.rotation)
        .add(p);
      pad.position.lerpVectors(padHome, held, grip);
      pad.scale.setScalar(1 + 0.18 * grip);
      pad.rotation.set(
        0.16 * grip,
        lounge.rotation.y + (b.rotation.y - pi - lounge.rotation.y) * grip,
        0.055 * Math.sin(clock * 7) * grip,
      );
    }
    // Step sideways onto the open side of the seat before bending the knees.
    // Reverse the same motion before resuming the walk to the desk.
    const atTable = sipping || cafeBlend > 0;
    cafeBlend = slide(cafeBlend, +sipping, dt / 1.16);
    const seated = ease((cafeBlend - 0.38) / 0.62);
    if (atTable) {
      p.x = stops.sip[1] + (diningSeat.x - stops.sip[1]) * ease(cafeBlend / 0.78);
      p.y += 0.199 * seated;
    }
    posture(dt, work, Math.max(sofa, seated));
    if (!root.hidden) television(gaming && grip === 1, dt, play);
    treadmill(run, timeHere);
    let nearDoor = Math.hypot(p.x + 9.22, p.z + 3.17) < 1.45;
    glassTravel = slide(glassTravel, nearDoor && walk ? 1 : 0, dt * 3.9);
    slider.position.x = curve(glassTravel) * 1.97;
    me.head.rotation.y = asleep ? 0.13 : Math.sin(clock * 0.86) * 0.125;
    me.head.rotation.z = Math.cos(clock * 1.23) * 0.033;
    me.head.rotation.x = work
      ? 0.14 + 0.045 * Math.sin(clock * 2.6)
      : asleep
        ? -0.04
        : a === "coffee"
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
    me.closedEyes.visible = asleep;
    const listening = session.update(clock, work, current);
    const cheer = work && timeHere > 10 && timeHere < 11.42;
    // Use the same phase as the legs and hands, even on slower renderers.
    if (dt > 0) {
      const crossed = (rate, phase = 0) =>
        Math.floor(clock * rate + phase) !== Math.floor((clock - dt) * rate + phase);
      if (stride && crossed((run ? 13 : 9.5) / pi)) play(run ? "run" : "step");
      if (cheer && timeHere - dt <= 10) play("cheer");
      if (work && !listening && !cheer && crossed(14 / pi, 0.5))
        play("key", 0.55 + Math.random() * 0.45);

      if (a === "coffee" && timeHere >= 5 && timeHere - dt < 5) play("cup");
      if (a === "wash" && timeHere < 4 && crossed(1.6)) play("water");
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
      arm.rotation.y = 0;
      arm.rotation.x = -stride * sign * 0.63;
      arm.rotation.z = sign * 0.19;

      arm.scale.y = 1;
      if (a === "wash") arm.rotation.x = -1.48 + 0.13 * Math.sin(clock * 12 + i * pi);
      if (work) {
        const typing = listening
          ? 0
          : Math.sin(clock * 14 + i * 2.73) * 0.026 + 0.009 * Math.sin(clock * 24 + i);
        const up = desktop.position.y + 0.154 - p.y - 0.987 + typing;
        arm.rotation.z = 0;
        arm.rotation.x = -pi / 2 - Math.atan2(up, 0.689);
        arm.scale.y = Math.hypot(up, 0.689) / 0.526;
        arm.position.x = sign * (0.234 + 0.046 * Math.cos(clock * 3 + i));
        if (!listening) me.head.rotation.y *= 0.48;
      } else arm.position.x = 0.374 * sign;

      if (grip > 0) {
        arm.position.x = sign * (0.374 - 0.144 * grip);
        arm.scale.y = 1 + 0.12 * grip;
        arm.rotation.x = (-1.415 + 0.04 * Math.sin(clock * 9 + i)) * grip;
        arm.rotation.z = sign * 0.19 * (1 - grip);
      }
      if (cheer) {
        let e = Math.sin(((timeHere - 10) * pi) / 1.42);
        arm.rotation.z = sign * 2.31 * e;
        arm.rotation.x *= 1 - e;
        arm.scale.y += (1 - arm.scale.y) * e;
      }
      if (i && a === "wave" && t < 2)
        arm.rotation.z +=
          Math.max(0, Math.min(1, t * 4, (2 - t) * 4)) * (1.93 + 0.27 * Math.sin(t * 13));
      if (i && a === "coffee" && !lifting) {
        arm.rotation.x = -1.21 - 0.35 * Math.sin(clock * 2);
        const take = ease((timeHere - 4.54) / 0.46);
        if (take > 0) {
          reach.copy(b.worldToLocal(pickup.copy(brewPoint))).sub(arm.position);
          reach.x += 0.13;
          arm.scale.y += (reach.length() / 0.526 - 1) * take;
          arm.quaternion.slerp(
            pickupRotation.setFromUnitVectors(down, reach.normalize()),
            take,
          );
        }
      }
      if (seated && !i) arm.rotation.x = -0.92 * seated;
      if (i && carrying) {
        // The hand tracks the handle. Lift, tip at the lips, then lower.
        const t = paused ? 2.45 : timeHere;
        const lift = sipping ? ease((t - 1.5) / 0.85) * ease((4.65 - t) / 0.92) : 0;
        const tip = sipping ? ease((t - 2.26) / 0.55) * ease((3.95 - t) / 0.55) : 0;
        mug.position.set(
          0.29 - 0.26 * lift,
          0.91 + 0.059 * seated + 0.219 * lift + 0.058 * tip,
          0.52 + 0.127 * lift,
        );
        if (lifting) {
          // Pull the cup clear of the drip tray before lowering it to walk.
          const machine = b.worldToLocal(pickup.copy(brewPoint));
          machine.z -= 0.32 * ease((timeHere - 5) / 0.38);
          mug.position.lerp(machine, 1 - ease((timeHere - 5.38) / 0.62));
        }
        mug.rotation.x = -0.42 * tip;
        me.head.rotation.x += 0.09 * lift - 0.2 * tip;
        me.head.rotation.y *= 1 - lift;
        reach.copy(mug.position).sub(arm.position);
        reach.x += 0.13;
        arm.scale.y = reach.length() / 0.526;
        arm.quaternion.setFromUnitVectors(down, reach.normalize());
      }
    }
    mug.visible = carrying;
    cup.visible = !carrying && !work;
    deskCup.visible = work;
    steam.visible = a === "coffee" && timeHere < 5;
    if (steam.visible && !paused) play("brew", 1, timeHere, rate.current);
    else stopPour();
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

    earth.rotation.y = -2.18 + 0.78 * Math.sin(clock * 0.28);
    pulses.forEach(([path, dot], i) =>
      dot.position.copy(path.getPoint((clock * 0.29 + i * 0.17) % 1)),
    );
  }

  const shots = [
    ["Studio", 0, 1.68, 0, 0.425, 0.55, 26.8, 18.55],
    ["Mini me", -0.15, 1.25, -0.15, 0.43, 0.125, 2.6, 2.9],
    ["Workspace", 1.65, 1.62, -5.76, 0.12, 0.46, 5.65, 4.05],
    ["AI companions", 1.53, 1.65, -5.98, 0.163, 0.113, 4.62, 2.53],
    ["Play area", -6.99, 1.84, 0.89, 0.59, 0.36, 8.35, 5.95],
    ["Basketball", -5.35, 1.96, 5.34, 0.29, 0.42, 10.3, 6.85],
    ["Gym", runner.x, 1.35, runner.z, gym.rotation.y + 0.46, 0.41, 4.52, 3.7],
    ["Bedroom", -4.17, 1.71, -5.3, 0.16, 0.46, 4.89, 5.21],
    ["Coffee station", 7.85, 1.76, -6.15, -0.96, 0.344, 6.16, 5.14],
    ["Washroom", -8.25, 1.73, -5.33, 0.13, 0.39, 4.87, 5.58],
    ["Experience", atlas.position.x, 1.67, atlas.position.z, 0.14, 0.21, 4.5, 4.43],
    ["Portrait", -0.15, 1.61, -0.15, 0.42, 0.085, 1.88, 1.82],
    ["Coffee break", diningSeat.x, 1.23, diningSeat.z + 0.62, 0.7, 0.31, 4.86, 3.65],
  ];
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
  // Only explicit selections count. Tours, auto-follow and resize also move the camera.
  function go(id) {
    if (current !== id) interact("camera", shots[id][0]);
    moveCamera(id);
  }
  function moveCamera(id, instant = false, keep = false) {
    if (!keep) {
      follow = false;
      inspecting = id === 1 || id === 11;
    }
    if (id === 5 && current !== 5) returnBall();
    if (id !== 5) returnIn = 0;
    current = id;
    session.display(current);
    target = shots[id].slice(1, 7);
    target[5] = Math.max(target[5], aspect * shots[id][7]);
    if (id === 0 && aspect < 0.96) {
      target[3] = 0.22;
      target[4] = 0.655;
      target[5] = 25.13;
    }
    if (inspecting) {
      if (action === "play" && !route.length) setTV(false);
      requested = false;
      step = 0;
      if (action !== "wave" || route.length) {
        next = "wave";
        seat = chairIn = cafeBlend = sofaBlend = sleepBlend = release = 0;
        arrive();
        pose(0);
      }
      status();
      wave = clock;
    }
    if (id === 3) target[1] += raised ? 0.089 : -0.104;
    if (instant || paused) state = target.slice();
    dirty = true;
    tray();
  }
  let width = 0,
    height = 0;
  function resize() {
    let w = gl.clientWidth,
      h = gl.clientHeight;
    // A hidden route reports a zero-size canvas. Keep its camera and buffers.
    if (!w || !h || (width === w && height === h)) return;
    width = w;
    height = h;
    aspect = w / h;
    let d = Math.min(
      devicePixelRatio,
      detail,
      (lite ? 900 : 1660) / w,
      (lite ? 730 : 1180) / h,
    );
    renderer.setSize(Math.round(w * d), Math.round(h * d), false);
    moveCamera(current, true, true);
  }
  const pins = [
    ["Freshen up", -8.63, 3.47, -5.6, 9],
    ["Sleep", -4.18, 2.03, -4.57, 7],
    ["Workspace", 1.54, 3.49, -6.46, 2],
    ["Play area", -9.29, 2.97, 0.53, 4],
    ["Coffee", 7.58, 2.46, -5.8, 8],
    ["Gym", consolePoint.x, consolePoint.y, consolePoint.z, 6],
    ["Experience", atlas.position.x, 3.5, atlas.position.z, 10],
    ["Basketball", rim.x, rim.y + 1.4, rim.z, 5],
    ["Mini me", 0, 2.83, 0, 1],
  ].map(([name, x, y, z, id]) => {
    let el = document.createElement("button");
    el.className = "hot";
    el.textContent = name;
    el.setAttribute("aria-label", name);
    el.onclick = () => {
      stopTour();
      if (id === 10) openAtlas();
      else go(id);
    };
    $("pins").append(el);
    return { el, pos: V(x, y, z), id };
  });
  const projected = V(0, 0, 0);
  const caption = $("desk-session");
  const workspace = pins.find(({ id }) => id === 2).pos;
  function positionCaption(w, h) {
    if (caption.hidden) return;
    const v = projected.copy(workspace).project(cam);
    const x = ((1 + v.x) * w) / 2;
    const y = ((1 - v.y) * h) / 2;
    const overview = current === 0;
    caption.classList.toggle("in-room", overview);
    caption.style.visibility =
      overview && (x < 0 || x > w || y < 0 || y > h) ? "hidden" : "";
    const half = caption.offsetWidth / 2;
    const left = overview ? T.MathUtils.clamp(x, half + 7, w - half - 7) : w / 2;
    const top = overview ? Math.max(6, y - caption.offsetHeight - 21) : 8;
    caption.style.left = left + "px";
    caption.style.top = top + "px";
    caption.style.setProperty(
      "--tip",
      T.MathUtils.clamp(x - left, 18 - half, half - 18) + "px",
    );
  }
  function positionPins() {
    let w = gl.clientWidth,
      h = gl.clientHeight,
      used = [];
    positionCaption(w, h);
    for (let { el, pos, id } of pins) {
      if (!labels || current !== 0 || (w < 600 && [1, 9, 5].includes(id))) {
        el.hidden = true;
        continue;
      }
      if (id === 1) {
        if (!me.body.visible || action !== "wave" || route.length) {
          el.hidden = true;
          continue;
        }
        pos.copy(me.body.position);
        pos.y += 2.92;
      }
      let v = projected.copy(pos).project(cam),
        x = ((1 + v.x) * w) / 2,
        y = ((1 - v.y) * h) / 2;
      el.hidden =
        y < 24 ||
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
    cam.position
      .copy(t)
      .addScaledVector(
        V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)),
        35,
      );
    cam.lookAt(t);
    lounge.visible = !(current === 9 && w < 11);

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
    // The desk close-up puts the camera between the seat and monitor.
    // Hide the foreground figure as a whole instead of clipping its limbs.
    const showBody = me.body.visible;
    if (current === 3 && w < 10) {
      me.body.visible = false;
      chair.visible = false;
    }
    renderer.render(scene, cam);
    me.body.visible = showBody;
    chair.visible = true;
    positionPins();
  }
  const sample = createFrameSample();
  // Browsers can stop animation frames entirely when the tab loses visibility.
  document.addEventListener("visibilitychange", sample.suspend, {
    signal: controller.signal,
  });
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (root.hidden && now - last < 250) {
      sample.suspend();
      return;
    }
    if (document.hidden || (!root.hidden && document.querySelector("dialog[open]"))) {
      sample.suspend();
      stopPour();
      last = now;
      return;
    }
    // Advance the same simulation at low frequency behind other studio pages.
    // Never render the hidden canvas or emit sound/haptics on those routes.
    if (root.hidden) {
      sample.suspend();
      let remaining = Math.min((now - last) / 1000, 1);
      last = now;
      while (remaining > 0) {
        const slice = Math.min(remaining, 0.08);
        if (!paused) {
          const delta = slice * rate.current;
          clock += delta;
          pose(delta);
        }
        if (speed.lengthSq() || rippleAge < 1 || returnIn > 0) advanceBall(slice);
        remaining -= slice;
      }
      dirty = true;
      return;
    }
    if (now - last < (lite ? 40 : 31)) return;
    const elapsed = now - last,
      dt = Math.min(0.082, elapsed / 1000);
    last = now;
    if (!state) return;
    if (!paused) {
      const simDt = dt * rate.current;
      clock += simDt;
      pose(simDt);
    }
    if (!paused || speed.lengthSq() > 0 || rippleAge < 1 || returnIn > 0) {
      advanceBall(dt);
      dirty = true;
    }
    let moving = false;
    for (let i = 0; i < 6; i++)
      if (Math.abs(target[i] - state[i]) > 0.0002) {
        state[i] += (target[i] - state[i]) * (paused ? 1 : 1 - Math.exp(-dt * 6.5));
        moving = true;
      }
    if (paused) sample.suspend();
    if (paused && !dirty && !moving) return;
    render();
    dirty = false;
    if (!paused && !sample.done) {
      const result = sample.frame(now);
      if (result)
        track(PortfolioEvents.studioPerformance, {
          mode: lite ? "lite" : "standard",
          ...result,
        });
    }
    if (elapsed > 74 && elapsed < 320 && detail > 0.72) {
      if (++lag > 19) {
        detail *= 0.8;
        track(PortfolioEvents.studioPerformance, {
          mode: lite ? "lite" : "standard",
          phase: "resolution_reduced",
        });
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
    "Floor lamp",
    "Bedside",
    "Room edges",
    "Kitchen",
    "Mirror",
  ];

  function toggleTV() {
    interact("tv", "screen", !picture.visible);
    setTV(!picture.visible);
  }
  function setTV(enabled) {
    if (picture.visible === enabled) return;
    picture.visible = enabled;
    play("switch");
    television(action === "play" && !route.length && sofaBlend >= 0.25, 0, play);
    dirty = true;
    if (current === 4) tray();
  }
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
    interact("light", lightNames[i], c.visible);
    play("switch");
    lightUpdate();
    $("notice").textContent = lightNames[i] + (c.visible ? " on" : " off");
    tray();
  }
  function master(value) {
    interact("light", "all", value);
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
    interact("desk", "raised", raised);
    play(raised ? "lift" : "lower");
    if (action !== "work" || route.length) send("work", "desk");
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
    if (current === 4)
      buttons.push(button(picture.visible ? "Turn TV off" : "Turn TV on", toggleTV));
    const act = actionsByName.find((key) => stops[key][5] === current);
    if (act != null && current !== 1 && current !== 2 && !(requested && act === next))
      buttons.push(
        button(stops[act][0], () => {
          send(act);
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
          interact("character", "wave");
          play("wave");
          wave = clock;
          paused = false;
          pause();
        }),
      );
    if (current === 2 && (action !== "work" || route.length))
      buttons.push(
        button("Work", () => {
          send("work");
        }),
      );
    if (current === 2)
      buttons.push(
        button(raised ? "Lower desk" : "Raise desk", deskLift),
        button("AI team", () => go(3)),
      );
    if (current === 3 && (action !== "work" || route.length))
      buttons.push(
        button("Work with AI", () => {
          send("work");
        }),
      );
    if (
      (current === 2 || current === 3) &&
      action === "work" &&
      !route.length &&
      paused
    ) {
      buttons.push(
        button("Next line", () => {
          session.advance();
          pose(0);
          dirty = true;
        }),
      );
    }
    if (current === 3) buttons.push(button("Meet the bots", () => $("guides").click()));
    if (current === 12 || (paused && current === 8)) {
      const id = current === 12 && action === "sip" ? "work" : "sip";
      buttons.push(
        button(stops[id][0], () => {
          send(id);
        }),
      );
    }
    if (current === 4 && picture.visible) buttons.push(button("Start game", playGame));
    if (current === 10) buttons.push(button("Experience", () => openAtlas()));
    if (current === 5) {
      const info = document.createElement("div");
      info.className = "shot-info";
      const tip = document.createElement("small");
      tip.textContent = "Drag ball to rim";
      info.append(score, tip);
      buttons.push(
        info,
        button("Shoot", () => {
          if (returnIn <= 0) shootAt(targetRim, "button");
        }),
        button("Return ball", returnBall),
      );
    }
    if (requested) buttons.push(button("End action", endAction));
    buttons.push(button("Room view", () => $("reset").click()));
    context.append(...buttons);
  }
  function menu() {
    show(
      "A day in the studio",
      '<p>Choose an activity. Mini me will continue the routine when it ends. The simulated day runs from 10 AM until around 2–3 AM in Islamabad. Open Experience for live local clocks.</p><div id="places">' +
        choices(actionsByName.map((key) => stops[key][0])) +
        '</div><button id="resumeDay" class="primary">Resume auto</button><button id="watch">Follow routine</button><button id="clothes">' +
        (model.wearingKnit ? "Try hoodie" : "Try sweater") +
        "</button>",
    );
    actions((i) => {
      modal.close();
      send(actionsByName[i]);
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
  function resumeDay(shouldFollow) {
    interact("routine", shouldFollow ? "follow" : "resume");
    stopTour();
    requested = inspecting = false;
    follow = shouldFollow;
    paused = false;
    pause();
    moveCamera(
      shouldFollow && !route.length && action !== "wave" ? stops[action][5] : 0,
      false,
      true,
    );
    status();
  }
  function pause() {
    if (paused) stopPour();
    onPause(paused);
    if (current === 2 || current === 3) tray();
    dirty = true;
  }
  $("motion").onclick = () => {
    stopTour();
    paused = !paused;
    interact("pause", "routine", paused);
    pause();
  };
  $("cycle").onclick = $("end-action").onclick = endAction;
  $("map").onclick = () => {
    show(
      "Studio map",
      '<div id="places">' +
        choices(shots.map((s) => s[0])) +
        "</div><p>Drag to turn the camera. Tap the character to talk, a lamp to switch it off or the ball to play basketball. Drag the ball to the rim and release to shoot.</p>",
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

  $("tour").onclick = () => {
    interact("tour", "studio", !tour);
    if (tour) {
      stopTour();
      return;
    }
    let order = [2, 3, 10, 4, 8, 6, 7, 9, 0];
    moveCamera(order.shift());
    $("tour").textContent = "Stop tour";
    tour = setInterval(() => {
      if (document.querySelector("dialog[open]")) return;
      moveCamera(order.shift());
      if (!order.length) stopTour();
    }, 3200);
  };
  const hands = new Map();
  let tap = null;
  function distance() {
    let [a, b] = Array.from(hands.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  // Wheel and pinch emit many DOM events. Count discovery once per room mount.
  const gestures = new Set();
  function gesture(name) {
    if (gestures.has(name)) return;
    gestures.add(name);
    interact("camera_gesture", name);
  }
  function zoom(f) {
    gesture("zoom");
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
        for (let o = h.object; o; o = o.parent) {
          if (
            !o.visible ||
            (current === 3 && state[5] < 10 && (o === me.body || o === chair))
          )
            return false;
        }
        return (
          h.object.isMesh && h.object.material.depthWrite && h.object.geometry !== geos.pl
        );
      });
  }
  // Keep the aiming guide out of the scene raycast and reuse its buffer.
  const targetRim = V(rim.x, rim.y, rim.z);
  const aimPlane = new T.Plane(V(0, 1, 0), -rim.y);
  const dots = new T.BufferAttribute(new Float32Array(16 * 3), 3);
  const guide = new T.Points(
    new T.BufferGeometry().setAttribute("position", dots),
    new T.PointsMaterial({
      size: 5,
      color: 0x84fadc,
      depthTest: false,
      sizeAttenuation: false,
    }),
  );
  guide.visible = guide.frustumCulled = false;
  guide.renderOrder = 10;
  scene.add(guide);
  function near(e, pos, pixels) {
    const box = gl.getBoundingClientRect(),
      v = projected.copy(pos).project(cam);
    return (
      Math.hypot(
        e.clientX - box.left - ((1 + v.x) * box.width) / 2,
        e.clientY - box.top - ((1 - v.y) * box.height) / 2,
      ) <= pixels
    );
  }
  function aim(e) {
    if (near(e, targetRim, e.pointerType === "touch" ? 16 : 10)) return targetRim;
    const end = rayAt(e).ray.intersectPlane(aimPlane, V());
    if (!end) return targetRim;
    return end.sub(puck.position).clampLength(0, 15).add(puck.position);
  }
  function shootAt(end, method) {
    track(PortfolioEvents.basketballShot, { method });
    const v = shotVelocity(puck.position, end);
    throwBall(v.x, v.z, v.y);
  }
  function previewShot(end) {
    const p = puck.position;
    for (let i = 0; i < dots.count; i++) {
      const f = (i + 1) / dots.count;
      dots.setXYZ(
        i,
        p.x + (end.x - p.x) * f,
        p.y + (end.y - p.y) * f + arcHeight * f * (1 - f),
        p.z + (end.z - p.z) * f,
      );
    }
    dots.needsUpdate = true;
    guide.visible = dirty = true;
  }
  let grab = null;
  function clearGrab() {
    grab = tap = null;
    guide.visible = false;
    dirty = true;
  }
  gl.onpointerdown = (e) => {
    stopTour();
    gl.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tap = hands.size === 1 ? [e.clientX, e.clientY] : null;
    if (!tap) {
      clearGrab();
      return;
    }
    const reach = Math.max(
      e.pointerType === "touch" ? 34 : 25,
      (gl.clientWidth * 0.36) / state[5] + 12,
    );
    if ((current === 0 || current === 5) && near(e, puck.position, reach))
      grab = tap.slice();
  };
  gl.onpointermove = (e) => {
    let v = hands.get(e.pointerId);
    if (!v) return;
    let a = hands.size === 2 ? distance() : 0;
    let dx = e.clientX - v.x,
      dy = e.clientY - v.y;
    v.x = e.clientX;
    v.y = e.clientY;
    if (grab) {
      previewShot(aim(e));
      return;
    }
    if (a) {
      zoom(a / Math.max(1, distance()));
      return;
    }
    if (tap && Math.hypot(v.x - tap[0], v.y - tap[1]) > 5) {
      gesture("rotate");
      tap = null;
    }
    target[3] = T.MathUtils.clamp(
      target[3] - dx * 0.006,
      current === 11 ? -0.91 : Math.min(-0.12, shots[current][4] - 0.55),
      current === 11 ? 1.83 : 1.53,
    );
    target[4] = T.MathUtils.clamp(target[4] + dy * 0.006, 0.05, 1.39);
    dirty = true;
  };
  gl.onpointercancel = (e) => {
    hands.delete(e.pointerId);
    clearGrab();
  };
  gl.onpointerup = (e) => {
    hands.delete(e.pointerId);
    if (grab) {
      let dx = e.clientX - grab[0],
        dz = e.clientY - grab[1];
      clearGrab();
      if (Math.hypot(dx, dz) < 6) {
        if (current !== 5) go(5);
        else returnBall();
      } else shootAt(aim(e), "drag");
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
      let j = bots.findIndex((a) => a.b === o);
      if (j !== -1) {
        if (action === "work" && !route.length && current !== 3) {
          session.begin(clock, j);
          go(3);
          pose(0);
        } else panel("chat", j);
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
      if (o === consolePod) {
        if (action === "run" && !route.length) endAction();
        else send("run");
        return;
      }
      if (o === tv || o === pad) {
        if (current !== 4) go(4);
        else if (o === tv || !picture.visible) toggleTV();
        else playGame();
        return;
      }
      if (o === atlas) {
        openAtlas();
        return;
      }
      if (o === espresso) {
        send("coffee");
        return;
      }
      if (o === lounge && hit.point.y > 1.75 && hit.point.z > 2.7) {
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
        [stand, 5],
        [dining, 12],
        [desk, 2],
        [lounge, 4],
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
    stopPour();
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
    $("content").onclick = $("end-action").onclick = null;
    actionStatus.hidden = $("end-action").hidden = true;
    disposeScene(scene);
    sun.shadow.dispose();
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }
  gl.addEventListener("webglcontextlost", lost, { signal: controller.signal });
  try {
    pause();
    resize();
    status();
    pose(0);
    advanceBall(0);
    if (state) render();
    observer.observe(gl);
    raf = requestAnimationFrame(frame);
  } catch (e) {
    destroy();
    throw e;
  }
  return destroy;
}
