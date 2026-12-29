import * as T from "three";
import { icons } from "./icons";
import { agents } from "./data";
import { likeness } from "./portrait";
import { createRally } from "./arcade";
import { makeHoop } from "./hoop";
import { basketball } from "./physics";
import { geo, paintEarth } from "./earth";
export async function createWorld(renderer, lite, locations, invalidate, yieldForInput) {
  const marks = agents.map(([, id]) => icons[id]);
  const pi = Math.PI,
    V = (x, y, z) => new T.Vector3(x, y, z);
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-8, 8, 6, -6, 0.1, 100);
  function add(p, m, x = 0, y = 0, z = 0) {
    p.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const group = (p, x, y, z) => add(p, new T.Group(), x, y, z);
  const world = group(scene);
  let seed = 8253;
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  const mats = {},
    geos = {},
    dark = 0x18172c,
    navy = 0x242440,
    cream = 0xfff0db,
    white = 0xfaf8ff,
    oak = 0xb06850,
    blue = 0x50ecff,
    pink = 0xff4abc,
    amber = 0xffb453,
    violet = 0x9063ff;
  function mat(c) {
    if (c.isMaterial) return c;
    return (mats[c] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.64 }));
  }
  function solid(c) {
    return (mats["s" + c] ??= new T.MeshBasicMaterial({ color: c }));
  }
  function mesh(p, g, x, y, z, c) {
    let o = add(p, new T.Mesh(g, mat(c)), x, y, z);
    o.castShadow = !o.material.isMeshBasicMaterial;
    o.receiveShadow = true;
    return o;
  }
  function box(p, x, y, z, w, h, d, c, r = 0) {
    if (lite && r < 0.045) r = 0;
    r = Math.min(r, w * 0.48, h * 0.48, d * 0.48);
    let id = [w, h, d, r].join(),
      g = geos[id];
    if (!g) {
      let n = r ? (r > 0.07 ? (lite ? 3 : 4) : 2) : 1;
      g = new T.BoxGeometry(w, h, d, n, n, n);
      if (r) {
        let a = g.attributes.position,
          m = g.attributes.normal,
          half = V(w * 0.5 - r, h * 0.5 - r, d * 0.5 - r),
          neg = half.clone().negate();
        for (let i = 0; i < a.count; i++) {
          let v = V().fromBufferAttribute(a, i),
            q = v.clone().clamp(neg, half),
            u = v.sub(q).normalize();
          m.setXYZ(i, u.x, u.y, u.z);
          q.addScaledVector(u, r);
          a.setXYZ(i, q.x, q.y, q.z);
        }
      }
      geos[id] = g;
    }
    return mesh(p, g, x, y, z, c);
  }
  function ball(p, x, y, z, a, b, d, c) {
    let o = mesh(
      p,
      (geos.ball ??= new T.SphereGeometry(1, lite ? 12 : 22, lite ? 8 : 16)),
      x,
      y,
      z,
      c,
    );
    o.scale.set(a, b, d);
    return o;
  }
  function cyl(p, x, y, z, r, h, c, b = r, n = 20) {
    let key = "c" + [r, b, h, n].join();
    return mesh(p, (geos[key] ??= new T.CylinderGeometry(r, b, h, n)), x, y, z, c);
  }
  function ring(p, x, y, z, r, t, c) {
    let o = mesh(p, new T.TorusGeometry(r, t, lite ? 6 : 8, lite ? 36 : 64), x, y, z, c);
    return o;
  }
  function tube(p, points, r, c) {
    let path = new T.CatmullRomCurve3(points.map((v) => V(...v)));
    return mesh(
      p,
      new T.TubeGeometry(
        path,
        Math.max(4, points.length * (lite ? 3 : 5)),
        r,
        lite ? 6 : 9,
        false,
      ),
      0,
      0,
      0,
      c,
    );
  }
  function canvas(w, h, paint) {
    let a = document.createElement("canvas");
    a.width = w;
    a.height = h;
    paint(a.getContext("2d"), w, h);
    let t = new T.CanvasTexture(a);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const soft = canvas(128, 128, (g) => {
    let a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    [1, 0.7, 0.29, 0.075, 0].forEach((v, i) =>
      a.addColorStop(i / 4, "rgba(255,255,255," + v + ")"),
    );
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  });
  function shadow(p, x, y, z, w, d, opacity = 0.8) {
    if (lite && (w < 1 || opacity < 0.6)) return;
    let o = mesh(
      p,
      (geos.pl ??= new T.PlaneGeometry()),
      x,
      y,
      z,
      new T.MeshBasicMaterial({
        map: soft,
        color: 0x0c031f,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    o.rotation.x = -pi / 2;
    o.scale.set(w, d, 1);
    o.receiveShadow = false;
  }
  function aura(p, x, y, z, c, s, a = 0.6) {
    if (lite && s < 1.9) return;
    let o = add(
      p,
      new T.Sprite(
        new T.SpriteMaterial({
          color: c,
          map: soft,
          opacity: a,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      x,
      y,
      z,
    );
    o.scale.setScalar(s);
    return o;
  }
  function lamp(p, x, y, z, c, power, dist) {
    if (lite || p === rim || (p === bedLight && z < -4)) return;
    return add(p, new T.PointLight(c, power, dist, 1.6), x, y, z);
  }
  function panel(p, x, y, z, w, h, texture) {
    let o = mesh(
      p,
      new T.PlaneGeometry(w, h),
      x,
      y,
      z,
      new T.MeshBasicMaterial({ map: texture, transparent: true }),
    );
    o.receiveShadow = false;
    return o;
  }
  function label(p, text, x, y, z, w, h, color = "#fff") {
    let map = canvas(512, 144, (g, a) => {
      g.fillStyle = color;
      g.font = "900 116px Arial";
      g.textAlign = "center";
      g.fillText(text, a / 2, 115, 500);
    });
    return panel(p, x, y, z, w, h, map);
  }
  const hemi = add(scene, new T.HemisphereLight(0xffefff, 0xbba0ff, 1.05)),
    sun = add(scene, new T.DirectionalLight(0xffdfce, 1.64), 4, 10, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 0.1,
    far: 40,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;
  const fillLight = add(scene, new T.DirectionalLight(0x8877ff, 1.6), -7, 5, -6);
  const circuits = [group(world), group(world), group(world), group(world)];
  const [deskLight, tvLight, bedLight, rim] = circuits;
  function strip(p, x, y, z, w, h, d, c) {
    let b = box(p, x, y, z, w, h, d, solid(c));
    if (y < 0.3) return b;
    let len = Math.max(w, d, h),
      n = lite ? 0 : Math.ceil(len / 0.88);
    for (let i = 0; i < n; i++) {
      let t = (i + 0.5) / n - 0.5;
      aura(p, x + t * w, y + t * h, z + t * d, c, 0.86, 0.22);
    }
    return b;
  }
  function city(p, x, y, z, w, h, buildings) {
    const tex = canvas(1024, 512, (g, W, H) => {
      let grad = g.createLinearGradient(0, 0, 0, H);
      ["#10103c", "#342a90", "#ac48bc", "#ff8b88", "#1d1f60"].forEach((c, i) =>
        grad.addColorStop(i / 4, c),
      );
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 190; i++) {
        g.fillStyle = "#ffffff99";
        g.fillRect(rand() * W, rand() * H * 0.58, 2, 2);
      }
      let cx = buildings ? 375 : 521,
        cy = buildings ? 171 : 225;
      g.fillStyle = "#ffbea0";
      g.beginPath();
      g.arc(cx, cy, buildings ? 63 : 108, 0, pi * 2);
      g.fill();
      for (let j = 0; j < 3; j++)
        for (let a = 0; a < W; a += buildings ? 48 : 3) {
          let top = buildings
            ? 170 + j * 100 + rand() * 125
            : 265 +
              j * 65 +
              Math.cos(a * 0.014 + j) * 40 +
              Math.sin(a * 0.025 + j) * 15 +
              rand() * 8;
          g.fillStyle = ["#594092", "#322e78", "#11163d"][j];
          g.fillRect(a, top, buildings ? 50 : 4, H);
          if (buildings) {
            for (let yy = top + 5; yy < H; yy += 13)
              for (let xx = a + 4; xx < a + 44; xx += 9)
                if (rand() < 0.42) {
                  g.fillStyle = rand() > 0.6 ? "#ffe1a7" : "#83cafb";
                  g.fillRect(xx, yy, 4, 6);
                }
          }
        }
      if (!buildings) {
        g.fillStyle = "#121546";
        g.fillRect(0, 376, W, 150);
        for (let i = 0; i < 130; i++) {
          g.fillStyle = rand() < 0.5 ? "#d052bac0" : "#8956ff";
          g.fillRect(380 + rand() * 230, 375 + rand() * 132, rand() * 100, 2);
        }
      }
    });
    return panel(p, x, y, z, w, h, tex);
  }
  function plant(p, x, y, z, s) {
    let o = group(p, x, y, z);
    o.scale.setScalar(s);
    shadow(o, 0, 0.015, 0, 1.25, 1.25);
    cyl(o, 0, 0.23, 0, 0.31, 0.46, cream, 0.24);
    cyl(o, 0, 0.46, 0, 0.295, 0.04, dark);
    for (let i = 0; i < 7; i++) {
      let a = i * 2.4,
        l = 0.22 + rand() * 0.28,
        t = group(o, 0, 0.44, 0);
      t.rotation.y = a;
      let b = ball(
        t,
        0.17,
        0.65 - l * 0.56,
        0,
        0.127,
        l,
        0.069,
        [0x30ac88, 0x168879, 0x68cc83][i % 3],
      );
      b.rotation.z = -0.3 - i * 0.07;
    }
  }
  function legs(p, x, y, z, w, d, c) {
    for (let k of [-1, 1])
      for (let j of [-1, 1])
        box(p, x + (k * w) / 2, y / 2, z + (j * d) / 2, 0.09, y, 0.09, c, 0.025);
  }

  scene.background = new T.Color(0x10101e);

  const skin = 0xec9c63,
    cut = 0x231a28,
    hair = 0x201a2a,
    suit = 0x5841db;

  function makePerson(x, z, guest = false) {
    const body = group(world, x, 0, z);
    body.rotation.y = 0.43;
    let hoodie = new T.MeshStandardMaterial({
      color: guest ? 0xe66d2e : suit,
      roughness: 0.84,
    });
    const details = group(body),
      sweater = group(body);
    sweater.visible = false;
    shadow(body, 0, 0.018, 0, 1.75, 1, 0.9);
    let legs = [];
    for (let j of [-1, 1]) {
      let leg = group(body);
      legs.push(leg);
      cyl(leg, j * 0.189, 0.34, 0, 0.161, 0.4, 0x272236, 0.132);
      box(leg, j * 0.2, 0.128, 0.058, 0.349, 0.195, 0.537, cream, 0.088);
      box(leg, j * 0.2, 0.074, 0.062, 0.365, 0.084, 0.556, white, 0.039);
      box(leg, j * 0.2, 0.196, 0.022, 0.32, 0.18, 0.37, guest ? 0xe66d2e : suit, 0.083);
      for (let k = 0; k < 3; k++)
        box(
          leg,
          j * 0.2,
          0.278 - k * 0.019,
          0.105 + 0.043 * k,
          0.192,
          0.024,
          0.026,
          cream,
          0.01,
        );
    }
    box(body, 0, 0.744, -0.01, 0.79, 0.76, 0.59, hoodie, 0.224);
    box(body, 0, 0.48, 0, 0.72, 0.119, 0.524, hoodie, 0.05);
    box(details, 0, 0.642, 0.273, 0.48, 0.18, 0.082, hoodie, 0.04);
    ball(details, 0, 1.07, -0.11, 0.474, 0.23, 0.401, hoodie);
    for (let j of [-1, 1])
      tube(
        details,
        [
          [j * 0.12, 1.059, 0.26],
          [j * 0.134, 0.912, 0.307],
          [j * 0.155, 0.792, 0.312],
        ],
        0.014,
        cream,
      );
    label(details, guest ? "HI" : "K", 0, 0.778, 0.362, 0.54, 0.169);
    ball(sweater, 0, 1.054, -0.022, 0.356, 0.11, 0.302, hoodie);
    let arms = [];
    for (let j of [-1, 1]) {
      let arm = group(body, j * 0.374, 0.987, 0);
      arm.rotation.z = 0.19 * j;
      arms.push(arm);
      ball(arm, 0, -0.214, 0, 0.143, 0.323, 0.157, hoodie);
      cyl(arm, 0, -0.41, 0, 0.122, 0.086, hoodie);
      ball(arm, 0, -0.526, 0.018, 0.112, 0.131, 0.112, guest ? skin : 0xe2a075);
      ball(arm, -0.046 * j, -0.504, 0.102, 0.066, 0.077, 0.071, guest ? skin : 0xe2a075);
    }
    const head = group(body, 0, 1.603, 0.012);
    let eyes = [];
    if (!guest) eyes = likeness(head, { mesh, canvas, group, ball, solid, lite, V, pi });
    else {
      box(head, 0, 0, 0, 1.25, 1.18, 1.067, skin, 0.425);
      for (let j of [-1, 1]) {
        ball(head, j * 0.615, -0.04, 0, 0.119, 0.16, 0.119, skin);
        ball(head, j * 0.684, -0.04, 0.05, 0.045, 0.09, 0.063, 0xab563d);
        let eye = group(head, 0.245 * j, -0.023, 0.519);
        eyes.push(eye);
        ball(eye, 0, 0, 0, 0.088, 0.123, 0.04, 0x231121);
        ball(eye, 0, 0.011, 0.012, 0.081, 0.104, 0.038, 0x0e0918);
        ball(eye, -0.025, 0.055, 0.049, 0.026, 0.028, 0.012, solid(0xfff5ea));
        ball(eye, 0.026, -0.043, 0.046, 0.01, 0.01, 0.01, solid(0xa7a4d9));
        tube(
          head,
          [
            [0.14 * j, 0.16, 0.548],
            [0.24 * j, 0.197, 0.543],
            [0.36 * j, 0.182, 0.519],
          ],
          0.032,
          cut,
        );
        ball(head, 0.39 * j, -0.134, 0.475, 0.087, 0.034, 0.022, 0xd16b50);
      }
      ball(head, 0, -0.115, 0.543, 0.067, 0.055, 0.049, skin);
      if (!guest) {
        ball(head, 0, -0.375, 0.193, 0.56, 0.247, 0.345, cut);
        for (let j of [-1, 1]) {
          tube(
            head,
            [
              [0.577 * j, 0.08, 0.184],
              [0.55 * j, -0.198, 0.319],
              [0.408 * j, -0.35, 0.436],
              [0.175 * j, -0.38, 0.513],
              [0, -0.43, 0.49],
            ],
            0.078,
            cut,
          );
          ball(head, 0.079 * j, -0.241, 0.542, 0.112, 0.04, 0.026, cut).rotation.z =
            -j * 0.25;
        }
        ball(head, 0, -0.31, 0.532, 0.154, 0.085, 0.023, skin);
      }
      tube(
        head,
        [
          [-0.078, -0.304, 0.555],
          [0, -0.335, 0.562],
          [0.078, -0.304, 0.555],
        ],
        0.015,
        0x6d2528,
      );
      box(head, 0, 0.283, -0.128, 1.326, 0.927, 1.056, hair, 0.398);
      for (let j of [-1, 1])
        ball(head, 0.556 * j, 0.22, 0.164, 0.099, 0.308, 0.185, hair);
      for (let i = 0; i < 6; i++) {
        let b = ball(
          head,
          -0.438 + i * 0.168,
          0.51 + Math.sin(i * 0.66) * 0.101,
          0.306,
          0.259,
          0.231,
          0.274,
          hair,
        );
        b.rotation.z = 0.55;
      }
      ball(head, -0.158, 0.524, 0.434, 0.475, 0.21, 0.211, hair).rotation.z = 0.287;
      ball(head, 0.369, 0.489, 0.359, 0.282, 0.19, 0.201, hair).rotation.z = -0.37;
      ball(head, -0.32, 0.646, 0.21, 0.383, 0.163, 0.282, hair).rotation.z = 0.22;
    }
    if (guest) {
      body.scale.setScalar(0.86);
      head.rotation.y = -0.42;
    }
    for (let leg of legs) {
      leg.position.y = 0.45;
      leg.children.forEach((o) => (o.position.y -= 0.45));
    }
    return { legs, body, arms, head, eyes, hoodie, details, sweater };
  }
  await yieldForInput();
  const me = makePerson(-0.15, -0.15),
    guest = makePerson(1.45, 0.18, true);
  guest.body.visible = false;
  await yieldForInput();
  const knit = canvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#dacbbe";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16)
      for (let y = -16; y < h + 20; y += 12) {
        ctx.lineCap = "round";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#fcf6eb";
        ctx.beginPath();
        ctx.moveTo(x + 4, y);
        ctx.lineTo(x + 7, y + 8);
        ctx.lineTo(x + 12, y);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(x + 4, y);
        ctx.lineTo(x + 7, y + 7);
        ctx.stroke();
      }
  });
  knit.wrapS = knit.wrapT = T.RepeatWrapping;
  let wearingKnit;
  function wear(on) {
    wearingKnit = on;
    me.sweater.visible = on;
    me.details.visible = !on;
    me.hoodie.color.setHex(on ? 0xfff4e6 : suit);
    me.hoodie.map = on ? knit : null;
    me.hoodie.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
  }
  wear(true);
  const logos = marks.map((svg) => {
    const map = canvas(128, 128, (g) => {
      g.fillStyle = "#fffaf5";
      g.beginPath();
      g.arc(64, 64, 63, 0, 2 * pi);
      g.fill();
    });
    let img = new Image();
    img.onload = () => {
      map.image.getContext("2d").drawImage(img, 19, 19, 90, 90);
      map.needsUpdate = true;
      invalidate();
    };
    img.src = svg;
    return map;
  });
  const bots = [];
  function bot(p, x, y, z, color, ident) {
    let b = group(p, x, y, z);
    b.rotation.y = 0.23;
    shadow(b, 0, 0.002, 0, 0.66, 0.47);
    box(b, 0, 0.15, 0, 0.233, 0.24, 0.201, color, 0.086);
    box(b, 0, 0.32, 0, 0.395, 0.282, 0.311, color, 0.105);
    box(b, 0, 0.326, 0.137, 0.321, 0.202, 0.068, dark, 0.032);
    const eyes = [],
      hands = [];
    for (let j of [-1, 1]) {
      eyes.push(ball(b, j * 0.068, 0.328, 0.176, 0.017, 0.043, 0.011, solid(0xabffff)));
      hands.push(ball(b, j * 0.14, 0.159, 0, 0.04, 0.08, 0.044, color));
      box(b, j * 0.075, 0.04, 0.03, 0.108, 0.06, 0.14, color, 0.028);
    }
    if (ident % 2 === 0) {
      cyl(b, 0, 0.49, 0, 0.01, 0.105, navy);
      ball(b, 0, 0.555, 0, 0.033, 0.033, 0.033, solid(color));
    } else
      for (let j of [-1, 1]) cyl(b, j * 0.125, 0.478, 0, 0.005, 0.129, color, 0.068, 5);
    let badge = panel(b, 0, 0.163, 0.108, 0.158, 0.158, logos[ident]);
    bots.push({ b, y, badge, eyes, hands });
    return b;
  }

  await yieldForInput();
  const room = group(world),
    bedroom = group(world, 0.93, 0, -2.36),
    kitchen = group(world, 8.22, 0, -6.31),
    bath = group(world, -8.29, 0, -5.12);
  bedLight.position.copy(bedroom.position);
  deskLight.position.set(2.48, 0, -2.375);

  box(room, 0, -0.32, 0, 21.26, 0.61, 14.86, 0x201f3a, 0.2);
  for (let j = 0; j < 32; j++)
    box(
      room,
      0,
      -0.045,
      -6.975 + j * 0.45,
      20.96,
      0.08,
      0.446,
      [0x504462, 0x504360, 0x554863][j % 3],
      0.01,
    );
  box(room, 0, 2.4, -7.29, 21.2, 4.83, 0.232, navy, 0.074);
  box(room, -10.57, 2.396, 0, 0.239, 4.834, 14.75, 0x302952, 0.07);
  for (let y of [4.65, 0.14]) {
    strip(rim, 0, y, -7.085, 20.86, 0.044, 0.046, violet);
    strip(rim, -10.39, y, 0, 0.034, 0.036, 14.32, pink);
  }
  strip(rim, 0, -0.213, 7.446, 20.83, 0.041, 0.033, blue);
  strip(rim, 10.643, -0.213, 0, 0.023, 0.04, 14.31, violet);
  for (let x of [-6.13, -1.64, 4.66])
    box(room, x, 2.36, -6.94, 0.16, 4.76, 0.423, 0x534978, 0.03);
  shadow(world, 0, -0.9, 0, 35, 25);
  for (let j = 0; j < 8; j++) shadow(room, -9 + j * 2.6, 0.006, -6.6, 6.8, 3, 0.51);
  for (let j = 0; j < 4; j++) shadow(room, -9.91, 0.014, -4.55 + 3 * j, 3.6, 6, 0.51);
  const left = group(room, -10.45, 0, 4.66);
  left.rotation.y = pi / 2;
  box(left, 0, 2.55, 0.04, 4.85, 3.55, 0.12, dark);
  city(left, 0, 2.55, 0.128, 4.69, 3.32, true);
  for (let x of [-2.34, -1.17, 0, 1.17, 2.34])
    box(left, x, 2.56, 0.16, 0.064, 3.32, 0.114, dark);
  box(left, 0, 0.85, 0.208, 4.76, 0.126, 0.46, navy, 0.04);
  box(left, 0, 3.62, 0.167, 4.68, 0.058, 0.085, dark);
  for (let i = 0; i < 13; i++)
    box(bedroom, -6.13 + i * 0.205, 2.23, -4.667, 0.131, 4.32, 0.197, 0x534366, 0.02);
  box(bedroom, -5.12, 0.225, -3.04, 1.94, 0.45, 3.04, 0x413048, 0.1);
  box(bedroom, -5.12, 0.572, -3.04, 1.94, 0.305, 3.03, cream, 0.125);
  box(bedroom, -5.12, 0.773, -2.58, 1.99, 0.195, 2.16, 0x5865ac, 0.091);
  box(bedroom, -5.12, 0.86, -3.49, 2.01, 0.076, 0.28, 0x99bdee, 0.036);
  box(bedroom, -5.12, 0.851, -4.106, 1.54, 0.284, 0.667, 0xe4ceff, 0.132);
  box(bedroom, -3.67, 0.38, -4.116, 0.71, 0.76, 0.71, oak, 0.055);
  function lightstand(p, g, x, y, z, h) {
    cyl(p, x, y + 0.035, z, 0.247, 0.07, dark);
    cyl(p, x, y + h * 0.5, z, 0.031, h, 0xb68761);
    cyl(p, x, y + h, z, 0.216, 0.413, 0x77708b, 0.326);
    cyl(g, x, y + h, z, 0.22, 0.423, solid(0xffce85), 0.33);
    aura(g, x, y + h, z, amber, 2.1, 0.59);
    lamp(g, x, y + h - 0.2, z, 0xff9a53, 3.8, 3.45);
  }
  lightstand(bedroom, bedLight, -3.67, 0.77, -4.116, 0.544);
  ring(bedLight, -5.07, 2.885, -4.45, 0.527, 0.052, solid(amber));
  aura(bedLight, -5.07, 2.885, -4.404, amber, 2.21, 0.54);
  lamp(bedLight, -5.02, 2.64, -3.99, 0xff8d47, 5, 3.9);
  for (let j = 0; j < 2; j++)
    box(
      bedroom,
      -5.48 + j * 0.773,
      0.906,
      -4.023,
      0.693,
      0.225,
      0.624,
      j ? 0xefaa82 : 0xb498eb,
      0.111,
    ).rotation.y = j * 0.1 - 0.06;
  for (let j = 0; j < 3; j++)
    box(bedroom, -5.88 + j * 0.15, 0.86, -2.548, 0.043, 0.026, 2.123, 0x9e9efb);
  for (let i = 0; i < 5; i++) {
    let x = -5.86 + rand() * 1.52,
      y = 2.13 + rand() * 1.5;
    if (Math.hypot(x + 5.07, y - 2.885) > 0.65)
      ball(bedLight, x, y, -4.458, 0.047, 0.047, 0.047, solid(cream));
  }

  shadow(bedroom, -5, 0.012, -3, 3.89, 5.47);
  box(bedroom, -4.95, 0.018, -2.83, 3.21, 0.035, 4.25, 0x55457a, 0.016);
  await yieldForInput();
  const desk = group(world, 1.65, 0, -6.13),
    desktop = group(desk, 0, 1.259, 0);
  shadow(desk, 0, 0.02, 0.04, 6, 2.78);
  for (let j of [-1, 1]) {
    box(desktop, j * 1.8, -0.44, 0, 0.15, 0.86, 0.254, navy, 0.03);
    box(desk, j * 1.8, 0.58, 0, 0.18, 1.15, 0.29, dark, 0.034);
    box(desk, j * 1.8, 0.06, 0, 0.2, 0.12, 1.216, dark, 0.032);
  }
  box(desktop, 0, -0.07, 0, 4.527, 0.14, 1.49, 0x976054, 0.065);
  box(desktop, 0, 0.013, 0.124, 2.66, 0.027, 1.067, navy, 0.011);
  function code(p, x, y, z, w, h) {
    let tex = canvas(768, 360, (g, W, H) => {
      g.fillStyle = "#101630";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "#232a53";
      g.fillRect(0, 0, W, 32);
      g.fillRect(0, 0, 136, H);
      for (let i = 0; i < 16; i++) {
        let y = 44 + i * 19;
        g.fillStyle = "#4d6b95";
        g.fillRect(22, y, 60 + rand() * 36, 7);
        let a = 157 + 18 * (i % 5);
        for (let j = 0; j < 5; j++) {
          let n = 17 + rand() * 94;
          g.fillStyle = ["#c787fa", "#68baff", "#68eacb", "#ff9278", "#fbcd7a"][
            Math.floor(rand() * 5)
          ];
          g.fillRect(a, y, n, 9);
          a += n + 14;
        }
      }
      for (let j = 0; j < 3; j++) {
        g.fillStyle = ["#f57969", "#ffd576", "#6bdf97"][j];
        g.fillRect(15 + 21 * j, 9, 12, 12);
      }
    });
    box(p, x, y, z, w + 0.13, h + 0.116, 0.098, 0x101225, 0.047);
    panel(p, x, y, z + 0.053, w, h, tex);
  }
  cyl(desktop, 0.037, 0.28, -0.538, 0.055, 0.55, dark);
  code(desktop, 0.056, 0.988, -0.479, 2.58, 1.047);
  const mac = group(desktop, 0, 0.052, 0.364);
  mac.rotation.y = 0;
  box(mac, 0, 0, 0, 1.056, 0.034, 0.651, 0xa2aecf, 0.016);
  box(mac, 0, 0.019, -0.078, 0.921, 0.016, 0.367, dark);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++)
      box(mac, i * 0.073 - 0.4, 0.028, j * 0.082 - 0.204, 0.061, 0.01, 0.063, 0x535476);
  const lid = group(mac, 0, 0, -0.313);
  lid.rotation.x = -0.24;
  code(lid, 0, 0.31, 0, 0.974, 0.526);
  box(lid, 0, 0.31, -0.06, 1.075, 0.62, 0.038, 0xbac3d5, 0.018);
  ball(desktop, 0.691, 0.091, 0.32, 0.101, 0.071, 0.177, white);
  const deskCup = group(desktop, 1.95, 0, 0.438);
  cyl(deskCup, 0, 0.145, 0, 0.115, 0.29, cream);
  cyl(deskCup, 0, 0.296, 0, 0.101, 0.01, 0x471a16);
  ring(deskCup, 0.117, 0.154, 0, 0.064, 0.019, cream);
  for (let j = 0; j < 4; j++)
    bot(
      desktop,
      [-1.94, -1.43, 1.027, 1.546][j],
      0.025,
      [0.19, 0.24, 0.13, -0.16][j],
      [0xff724b, cream, 0x4773ff, 0x60587c][j],
      j,
    );
  const chair = group(desk, -1.34, 0, 1.57);
  chair.rotation.y = 2.61;
  cyl(chair, 0, 0.27, 0, 0.086, 0.4, 0xa3b2d1);
  for (let j = 0; j < 5; j++) {
    let a = (j * 2 * pi) / 5;
    let o = group(chair);
    o.rotation.y = a;
    box(o, 0, 0.14, 0.242, 0.084, 0.08, 0.56, dark, 0.027);
    ball(o, 0, 0.091, 0.481, 0.081, 0.086, 0.065, dark);
  }
  box(chair, 0, 0.498, 0, 0.89, 0.21, 0.89, dark, 0.099);
  box(chair, 0, 1.124, -0.54, 0.85, 1.127, 0.198, 0x35304e, 0.09).rotation.x = -0.127;
  box(chair, 0, 1.689, -0.652, 0.669, 0.29, 0.23, dark, 0.104);
  for (let j of [-1, 1]) {
    box(chair, j * 0.469, 0.72, 0.05, 0.048, 0.361, 0.053, navy);
    box(chair, j * 0.469, 0.91, 0.06, 0.132, 0.076, 0.459, dark, 0.037);
  }
  const rail = group(deskLight);
  strip(rail, -0.84, 1.06, -3.03, 4.28, 0.034, 0.034, blue);
  lamp(rail, -0.85, 2.24, -3.4, 0x359bff, 5.3, 4);
  for (let i = 0; i < 7; i++) {
    let x = -2.68 + i * 0.369,
      y = 3.4 + (i % 3 == 0 ? -0.238 : 0.126);
    let c = i % 2 ? blue : violet;
    cyl(deskLight, x, y, -4.58, 0.238, 0.097, solid(c), 0.238, 6).rotation.x = pi / 2;
    aura(deskLight, x, y, -4.49, c, 1.31, 0.38);
  }
  label(deskLight, "< K />", 0.584, 3.53, -4.53, 1.88, 0.751, "#ff94eb");
  aura(deskLight, 0.584, 3.52, -4.56, pink, 2.6, 0.63);
  lamp(deskLight, 0.51, 3.56, -4.03, pink, 4.5, 3.7);

  await yieldForInput();
  const lounge = group(world, -10.08, 0, 0.53);
  lounge.rotation.y = pi / 2;
  tvLight.position.copy(lounge.position);
  tvLight.rotation.y = lounge.rotation.y;
  box(lounge, 0, 2.202, -0.034, 4.278, 3.911, 0.222, 0x28243e, 0.09);
  for (let j = -8; j <= 8; j++)
    box(lounge, j * 0.243, 2.233, 0.12, 0.209, 3.827, 0.105, 0x3d3457, 0.015);
  box(lounge, 0, 2.49, 0.261, 3.795, 2.225, 0.17, 0x111324, 0.081);
  // Keep the dark glass pickable, even when nothing is powered.
  const tv = group(lounge),
    picture = group(tv);
  box(tv, 0, 2.49, 0.35, 3.664, 2.064, 0.01, solid(0x0a0c18));
  const standby = ball(tv, 1.69, 1.413, 0.357, 0.029, 0.014, 0.012, solid(0xff7469));
  picture.visible = false;
  let wallpaper;
  box(lounge, 0, 0.54, 0.512, 4.057, 0.61, 0.78, dark, 0.046);
  for (let j of [-1, 0, 1])
    box(lounge, j * 1.34, 0.54, 0.905, 1.295, 0.513, 0.05, 0x63415a, 0.024);
  box(lounge, 0, 0.925, 0.586, 1.77, 0.145, 0.224, navy, 0.059);
  for (let j of [-1, 1])
    box(
      lounge,
      1.606 + 0.088 * j,
      1.303,
      0.55,
      0.065,
      0.923,
      0.51,
      white,
      0.028,
    ).rotation.z = -j * 0.103;
  box(lounge, 1.606, 1.27, 0.55, 0.154, 0.806, 0.471, dark);
  strip(picture, 0.03, 1.275, 0.248, 3.859, 0.052, 0.057, pink);
  strip(picture, 0.03, 0.247, 0.928, 3.884, 0.032, 0.052, violet);
  const spill = lamp(picture, 0.04, 2.41, 0.94, pink, 6, 4.2);
  for (const x of [-1.76, 1.76]) aura(picture, x, 2.48, 0.22, violet, 2.75, 0.4);
  plant(lounge, -1.665, 0.85, 0.56, 0.67);
  box(lounge, 0, 0.037, 4.03, 4.07, 0.056, 5.38, 0x443e89, 0.027);
  for (let x of [-1.83, 1.83]) box(lounge, x, 0.078, 3.78, 0.05, 0.007, 4.5, 0x8f7ebf);
  let couch = group(lounge, 0, 0, 5.88);
  shadow(couch, 0, 0.069, 0, 5.774, 2.19);
  box(couch, 0, 0.315, 0, 3.58, 0.45, 1.339, 0x594279, 0.218);
  box(couch, 0, 0.846, 0.481, 3.49, 1.019, 0.34, 0x765199, 0.17);
  for (let j of [-1, 1]) {
    box(couch, j * 1.62, 0.637, 0, 0.4, 0.685, 1.39, 0x855ba6, 0.19);
    box(couch, j * 0.699, 0.581, -0.156, 1.359, 0.249, 0.985, 0x9069b8, 0.118);
    box(couch, j * 0.681, 0.988, 0.266, 1.342, 0.747, 0.35, 0x8a63ad, 0.158);
    box(
      couch,
      j * 1.088,
      0.999,
      -0.054,
      0.603,
      0.548,
      0.26,
      j == 1 ? 0xd65091 : 0x5aadc3,
      0.126,
    ).rotation.z = 0.22 * j;
  }
  cyl(lounge, 0, 0.562, 3.081, 0.84, 0.088, oak);
  legs(lounge, 0, 0.547, 3.081, 0.778, 0.744, dark);
  const pad = group(world);
  pad.position.copy(lounge.localToWorld(V(0, 0.68, 3.111)));
  pad.rotation.y = lounge.rotation.y;
  box(pad, 0, 0, 0, 0.435, 0.147, 0.226, white, 0.066);
  for (let j of [-1, 1]) {
    cyl(pad, j * 0.125, 0.08, -0.011, 0.046, 0.036, dark);
    ball(pad, j * 0.167, -0.01, 0.089, 0.09, 0.07, 0.136, white);
  }
  box(pad, 0, 0.067, 0, 0.12, 0.022, 0.08, solid(blue));
  let rally, screen;
  function television(playing, dt, play) {
    standby.visible = !picture.visible;
    if (!picture.visible) return;
    if (spill) spill.color.setHex(playing ? blue : pink);
    if (!playing) {
      if (screen) screen.visible = false;
      wallpaper ??= city(picture, 0, 2.49, 0.36, 3.664, 2.064, false);
      wallpaper.visible = true;
      return;
    }
    if (wallpaper) wallpaper.visible = false;
    if (!screen) {
      const texture = canvas(352, 198, (g, w, h) => {
        g.fillStyle = "#161532";
        g.fillRect(0, 0, w, h);
        for (const x of [39, 310]) {
          g.fillStyle = "#80efd6";
          g.fillRect(x, 22, 3, 154);
        }
        g.setTransform(0.6, 0, 0, 0.6, 50, 0);
        // Keep controller feedback local to the visitor's own game.
        rally = createRally(g, (cue) => play(cue, 0.52, 0, 1, false));
      });
      texture.generateMipmaps = false;
      texture.minFilter = T.LinearFilter;
      screen = panel(picture, 0, 2.49, 0.368, 3.664, 2.064, texture);
      screen.visible = false;
    }
    if (!screen.visible) {
      rally.reset();
      screen.visible = true;
    }
    if (!rally.running) rally.start();
    rally.tick(dt);
    screen.material.map.needsUpdate = true;
  }
  lightstand(lounge, tvLight, -2.43, 0, 0.58, 2.18);

  const steam = group(world, 7.58, 1.81, -5.88);
  const gym = group(world, 1.18, 0, 4.94);
  gym.rotation.y = -pi / 2;
  box(gym, -0.42, 0.027, 0, 3.11, 0.053, 1.787, 0x1e203a, 0.023);
  box(gym, -0.42, 0.182, 0, 2.59, 0.243, 1.079, 0x666680, 0.102);
  box(gym, -0.411, 0.306, 0, 2.233, 0.06, 0.938, dark);
  for (let j of [-1, 1]) {
    box(gym, -1.264, 0.97, j * 0.481, 0.076, 1.539, 0.088, dark).rotation.z = 0.155;
    box(gym, -1.193, 1.318, j * 0.46, 0.526, 0.093, 0.097, navy, 0.039);
    const edge = group(rim);
    edge.position.copy(gym.position);
    edge.rotation.y = gym.rotation.y;
    strip(edge, -0.42, 0.285, j * 0.522, 2.22, 0.022, 0.02, blue);
  }
  // The belt travels toward +X, opposite the runner. Scroll a single texture.
  const tread = canvas(256, 96, (g, w, h) => {
    g.fillStyle = "#181a2c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3b3e51";
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
    for (const y of [4, h - 9]) {
      g.fillStyle = "#75f0da";
      for (let x = 0; x < w; x += 64) g.fillRect(x, y, 19, 5);
    }
  });
  tread.wrapS = T.RepeatWrapping;
  panel(gym, -0.411, 0.339, 0, 2.218, 0.928, tread).rotation.x = -pi / 2;
  const consolePod = group(gym, -1.37, 1.68, 0);
  consolePod.rotation.z = 0.39;
  box(consolePod, 0, 0, 0, 0.22, 0.55, 1.27, dark, 0.09);
  const display = canvas(256, 80, () => {});
  panel(consolePod, 0.113, 0.073, 0, 1.04, 0.325, display).rotation.y = pi / 2;
  for (const [z, color] of [
    [0.4, 0x73ffe1],
    [0.22, 0x73ffe1],
    [0, 0xff526e],
    [-0.22, 0xd8d6ed],
    [-0.4, 0xd8d6ed],
  ]) {
    cyl(
      consolePod,
      0.12,
      -0.162,
      z,
      z === 0 ? 0.066 : 0.048,
      0.045,
      solid(color),
    ).rotation.z = pi / 2;
  }
  let lastSecond;
  function treadmill(running, time) {
    const seconds = running ? Math.floor(time) : -1;
    if (running) tread.offset.x = -((time * 2.5) / 2.218) % 1;
    if (lastSecond === seconds) return;
    lastSecond = seconds;
    const g = display.image.getContext("2d");
    g.fillStyle = "#091730";
    g.fillRect(0, 0, 256, 80);
    g.fillStyle = "#80efd6";
    g.font = "bold 18px monospace";
    g.fillText("KM/H", 10, 21);
    g.fillText("TIME", 140, 21);
    g.font = "bold 36px monospace";
    g.fillText(running ? "9.0" : "0.0", 10, 62);
    g.fillText(
      running
        ? String(Math.floor(seconds / 60) % 100).padStart(2, "0") +
            ":" +
            String(seconds % 60).padStart(2, "0")
        : "00:00",
      135,
      62,
    );
    display.needsUpdate = true;
  }
  treadmill(false, 0);
  shadow(chair, 0, 0.014, 0, 2.56, 2.19);
  shadow(lounge, 0, 0.096, 3.08, 2.87, 2.44);
  shadow(lounge, 0, 0.013, 0.58, 7, 2);
  plant(room, 5.12, 0, -6.21, 1.19);
  plant(room, 9.1, 0, 5.98, 1.76);

  const duvet = group(world, -4.19, 0, -4.71);
  box(duvet, 0, 1.231, 0, 2.014, 0.964, 1.865, 0x626cbc, 0.31);
  box(duvet, 0, 1.575, -0.713, 2.018, 0.338, 0.317, 0xa1bdee, 0.138);
  let sleepNote = label(duvet, "z Z", 0.48, 2.4, -1.38, 0.692, 0.422, "#ccedff");
  duvet.visible = false;
  const portrait = lamp(world, 1.56, 3.51, 2.36, 0xffcdaf, 5.1, 6);
  const brewLight = group(world),
    washLight = group(world),
    bathDoor = group(bath);
  circuits.push(brewLight, washLight);
  box(kitchen, 0, 0.63, 0, 3.46, 1.257, 1.366, 0x153950, 0.068);
  box(kitchen, 0, 1.279, 0, 3.57, 0.14, 1.46, 0xf7cdac, 0.058);
  for (let i = -1; i <= 1; i++) {
    box(kitchen, i * 1.137, 0.668, 0.695, 1.08, 1.093, 0.055, 0x36677a, 0.024);
    box(kitchen, i * 1.137, 1.03, 0.738, 0.394, 0.046, 0.061, amber, 0.019);
    box(kitchen, i * 1.137, 3.57, -0.484, 1.12, 1.115, 0.618, oak, 0.053);
  }
  box(kitchen, 0, 2.2, -0.73, 3.41, 1.61, 0.095, 0x98a8ab);
  strip(brewLight, 8.22, 2.956, -6.53, 3.26, 0.056, 0.047, amber);
  const espresso = group(kitchen, -0.64, 1.354, 0.158);
  box(espresso, 0, 0.461, -0.199, 1.022, 0.949, 0.494, 0xde7653, 0.095);
  box(espresso, 0, 0.81, 0.079, 1.03, 0.334, 0.748, 0xf5966c, 0.081);
  box(espresso, 0, 0.072, 0.153, 1.03, 0.135, 0.686, dark, 0.045);
  cyl(espresso, 0, 0.581, 0.224, 0.106, 0.164, navy);
  for (let i of [-1, 1])
    ball(
      espresso,
      0.293 * i,
      0.8,
      0.45,
      0.046,
      0.046,
      0.021,
      solid(i < 0 ? blue : cream),
    );
  const cup = group(espresso, 0, 0.149, 0.249);
  cyl(cup, 0, 0.136, 0, 0.166, 0.276, cream, 0.13);
  ring(cup, 0.16, 0.136, 0, 0.086, 0.022, cream);
  cyl(cup, 0, 0.274, 0, 0.145, 0.01, 0x572715);
  for (let i = 0; i < 3; i++)
    ball(
      steam,
      0,
      0,
      0,
      0.058,
      0.102,
      0.048,
      new T.MeshBasicMaterial({
        color: cream,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    );
  plant(kitchen, 1.42, 1.36, -0.04, 0.654);
  for (let i = 0; i < 2; i++) {
    cyl(kitchen, 0.39 + 0.375 * i, 1.611, 0.14, 0.147, 0.52, i ? 0x519393 : cream);
    cyl(kitchen, 0.39 + 0.375 * i, 1.896, 0.14, 0.154, 0.063, oak);
  }
  box(bath, 0, 0.027, 0, 4.21, 0.058, 4.03, 0x557e91);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 6; j++)
      box(
        bath,
        -1.779 + i * 0.587,
        0.38 + j * 0.719,
        -1.926,
        0.569,
        0.698,
        0.094,
        (i + j) % 2 ? 0x326477 : 0x427187,
        0.023,
      );
  box(bath, 2.01, 1.805, -0.472, 0.124, 3.62, 3.048, 0x544f73, 0.04);
  box(bath, -0.954, 0.53, -1.305, 1.796, 0.979, 0.973, 0x8e6770, 0.076);
  box(bath, -0.954, 1.044, -1.305, 1.897, 0.138, 1.069, cream, 0.041);
  ball(bath, -0.96, 1.143, -1.24, 0.58, 0.21, 0.385, white);
  ball(bath, -0.96, 1.259, -1.24, 0.433, 0.109, 0.246, 0x85c8cf);
  cyl(bath, -0.96, 1.355, -1.622, 0.043, 0.49, navy);
  cyl(bath, -0.96, 2.41, -1.82, 0.77, 0.111, 0x96bad3).rotation.x = pi / 2;
  ring(washLight, -9.25, 2.41, -6.852, 0.786, 0.047, solid(0xa6fff4));
  aura(washLight, -9.25, 2.41, -6.804, blue, 2.97, 0.48);
  box(bath, 0.98, 0.182, -0.772, 1.74, 0.25, 1.977, cream, 0.111);
  cyl(bath, 1.08, 1.68, -1.68, 0.038, 2.89, navy);
  cyl(bath, 1.08, 3.099, -1.32, 0.042, 0.72, navy).rotation.x = pi / 2;
  cyl(bath, 1.08, 3.03, -0.987, 0.307, 0.101, navy);
  box(
    bath,
    0.168,
    1.65,
    -0.884,
    0.061,
    3.12,
    1.91,
    new T.MeshStandardMaterial({ color: 0x8efbff, transparent: true, opacity: 0.31 }),
  );
  box(bath, -0.834, 0.075, -0.06, 1.79, 0.055, 0.792, 0x87c5cc, 0.026);

  await yieldForInput();
  const frost = canvas(384, 384, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    ["#438199", "#b3ede7", "#7eafcf", "#9ae4db", "#6a92b5"].forEach((c, i) =>
      grad.addColorStop(i / 4, c),
    );
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = i % 2 ? "#fff2" : "#121a3020";
      g.fillRect(rand() * w, rand() * h, 1.6, 1.6);
    }
    for (let x = 0; x < w; x += 9) {
      g.fillStyle = "#ffffff2b";
      g.fillRect(x, 0, 2, h);
      g.fillStyle = "#20436630";
      g.fillRect(x + 3, 0, 1, h);
    }
  });
  const frosted = new T.MeshStandardMaterial({
    map: frost,
    roughness: 0.43,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const slider = group(bathDoor);
  for (let [par, x, width] of [
    [bathDoor, 1.02, 2.02],
    [slider, -1.02, 2.04],
  ]) {
    let z = par === slider ? 2 : 1.92;
    box(par, x, 1.874, z, width, 3.7, 0.056, frosted);
    for (let i of [-1, 1]) {
      box(par, x + (i * width) / 2, 1.88, z, 0.043, 3.76, 0.085, navy);
      box(par, x, 1.88 + i * 1.85, z, width, 0.054, 0.086, navy);
    }
    box(par, x, 2.87, z + 0.032, width, 0.035, 0.018, cream);
  }
  box(slider, -0.29, 1.72, 2.086, 0.06, 0.77, 0.08, 0x223a52, 0.026);
  const latch = box(
    slider,
    -0.29,
    2.216,
    2.086,
    0.075,
    0.075,
    0.08,
    solid(0x77ffe3),
    0.032,
  );
  label(bathDoor, "BATH", 1.04, 2.23, 2.009, 1.06, 0.31, "#203150");
  box(bath, 2.01, 1.86, 1.502, 0.063, 3.72, 0.96, frosted);

  await yieldForInput();
  // The rear chair has a clear approach from the coffee machine.
  const dining = group(world, 7.25, 0, -1.14);
  const diningSeat = V(0, 0, -1.36);
  shadow(dining, 0, 0.018, 0, 3.8, 3.8);
  cyl(dining, 0, 0.97, 0, 0.77, 0.094, 0xd79769);
  cyl(dining, 0, 0.46, 0, 0.096, 0.92, oak, 0.243);
  for (let i = 0; i < 4; i++) {
    const chair = group(dining);
    chair.rotation.y = (i * pi) / 2;
    const z = i === 2 ? -diningSeat.z : 1.09;
    legs(chair, 0, 0.52, z, 0.484, 0.42, oak);
    box(chair, 0, 0.525, z, 0.711, 0.13, 0.65, 0x42798c, 0.055);
    box(chair, 0, 0.809, z + 0.32, 0.69, 0.645, 0.096, 0x4e90a3, 0.045);
    cyl(chair, 0, 1.026, 0.56, 0.152, 0.016, 0x734134);
  }
  plant(dining, 0, 1.02, 0, 0.34);
  dining.localToWorld(diningSeat);
  const atlas = group(world, 5.58, 0, 4.82),
    earth = group(atlas, 0, 1.74, 0);
  shadow(atlas, 0, 0.018, 0, 4.6, 3.6);
  cyl(atlas, 0, 0.132, 0, 1.22, 0.264, navy, 1.34, 48);
  for (let r of [0.84, 1.13])
    ring(atlas, 0, 0.274, 0, r, 0.02, solid(blue)).rotation.x = pi / 2;
  let globeTex = canvas(768, 384, (g, W, H) => paintEarth(g, W, H, true));
  mesh(
    earth,
    new T.SphereGeometry(1.17, 44, 28),
    0,
    0,
    0,
    new T.MeshBasicMaterial({ map: globeTex }),
  );

  const pulses = [];
  const [homeX, homeY] = locations[0];
  for (const [i, [x, y]] of locations.entries()) {
    const a = geo(homeX, homeY, 1.19),
      b = geo(x, y, 1.19);
    const radius = i === 0 ? 0.086 : 0.058;
    ball(
      earth,
      ...b.toArray(),
      radius,
      radius,
      radius,
      solid(i === 0 ? amber : 0x82ffda),
    );
    if (i === 0) continue;
    let axis = a.clone().cross(b).normalize(),
      angle = a.angleTo(b);
    let curve = new T.CatmullRomCurve3(
      Array.from({ length: 29 }, (_, i) =>
        a
          .clone()
          .applyAxisAngle(axis, (angle * i) / 28)
          .multiplyScalar(1 + 0.285 * Math.sin((pi * i) / 28)),
      ),
    );
    mesh(earth, new T.TubeGeometry(curve, 32, 0.012, 5, false), 0, 0, 0, solid(0x66ffde));
    pulses.push([curve, ball(earth, 0, 0, 0, 0.045, 0.045, 0.045, solid(white))]);
  }
  earth.rotation.y = -2.12;

  const stand = makeHoop({ world, group, box, ring, tube, solid, shadow });
  const { puck, hoops, throwBall, bounce, speed, recall } = basketball({
    world,
    V,
    group,
    ball,
    ring,
    shadow,
    dark,
    room,
    stand,
    dining,
    bedroom,
    kitchen,
    cup,
    deskCup,
    gym,
    lounge,
    bath,
    bathDoor,
    slider,
    desk,
    chair,
    desktop,
    bots,
    lid,
    atlas,
    earth,
    me,
    guest,
    invalidate,
  });
  // Bake static geometry once per zone, keeping interactive objects separate.
  function bake(parent, except = []) {
    let sets = [[], []];
    parent.updateWorldMatrix(true, true);
    let inv = parent.matrixWorld.clone().invert();
    function visit(o) {
      if (except.includes(o)) return;
      if (o.isMesh && !o.material.map && !o.material.transparent)
        sets[+!!o.material.isMeshBasicMaterial].push(o);
      o.children.forEach(visit);
    }
    visit(parent);
    sets.forEach((list, k) => {
      if (list.length < 2) return;
      let n = 0,
        idx = 0;
      for (const o of list) {
        let g = o.geometry;
        n += g.attributes.position.count;
        idx += g.index?.count || g.attributes.position.count;
      }
      let pos = new Float32Array(n * 3),
        norm = new Float32Array(n * 3),
        col = new Float32Array(n * 3),
        ix = new (n > 65535 ? Uint32Array : Uint16Array)(idx);
      let j = 0,
        ii = 0,
        v = V(),
        m = new T.Matrix4(),
        nm = new T.Matrix3();
      for (const o of list) {
        let g = o.geometry;
        m.multiplyMatrices(inv, o.matrixWorld);
        nm.getNormalMatrix(m);
        let count = g.attributes.position.count;
        for (let q = 0; q < (g.index?.count || count); q++)
          ix[ii++] = j + (g.index ? g.index.getX(q) : q);
        for (let i = 0; i < count; i++, j++) {
          v.fromBufferAttribute(g.attributes.position, i)
            .applyMatrix4(m)
            .toArray(pos, j * 3);
          v.fromBufferAttribute(g.attributes.normal, i)
            .applyNormalMatrix(nm)
            .toArray(norm, j * 3);
          o.material.color.toArray(col, j * 3);
        }
        o.removeFromParent();
      }
      const g = new T.BufferGeometry();
      for (let [att, b] of [
        ["position", pos],
        ["normal", norm],
        ["color", col],
      ])
        g.setAttribute(att, new T.BufferAttribute(b, 3));
      g.setIndex(new T.BufferAttribute(ix, 1));
      mesh(
        parent,
        g,
        0,
        0,
        0,
        k
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
      );
    });
  }
  await yieldForInput();
  for (let o of [...me.legs, ...me.eyes]) bake(o);
  if (lite) {
    bake(me.head, me.eyes);
    for (let o of me.arms)
      bake(o, [...o.children.filter((c) => c.material === me.hoodie)]);
  }
  await yieldForInput();
  bake(room);
  bake(dining);
  bake(stand);
  bake(bedroom);
  bake(bath, [bathDoor]);
  bake(kitchen, [espresso]);
  bake(espresso, [cup]);
  await yieldForInput();
  bake(gym, [consolePod]);
  bake(consolePod);
  bake(lounge, [tv]);
  bake(pad);
  bake(desk, [desktop, chair]);
  await yieldForInput();
  bake(chair);
  bake(desktop, [deskCup, lid, ...bots.map((o) => o.b)]);
  bake(lid);
  bots.forEach(({ b, eyes, hands }) => bake(b, [...eyes, ...hands]));
  await yieldForInput();
  bake(guest.body, [guest.head]);
  bake(guest.head);
  bake(deskLight, [rail]);
  bake(tvLight);
  bake(picture);
  bake(bedLight);
  bake(rim);
  bake(puck);
  me.body.traverse((o) => {
    o.castShadow = false;
  });
  guest.body.traverse((o) => {
    o.castShadow = false;
  });

  return {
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
    deskLight,
    tvLight,
    bedLight,
    rim,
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
    cup,
    deskCup,
    earth,
    pulses,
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
    dining,
    diningSeat,
    hoops,
    throwBall,
    bounce,
    speed,
    recall,
    get wearingKnit() {
      return wearingKnit;
    },
  };
}
