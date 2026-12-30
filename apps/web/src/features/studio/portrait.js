import * as T from "three";

export const complexion = 0xe7ac88;

export function likeness(head, { mesh, canvas, group, ball, lite, V, pi }) {
  const sat = (x) => Math.min(1, Math.max(0, x)),
    smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x)),
    gauss = (x) => Math.exp(-x * x);
  const closedEyes = group(head),
    eyes = [],
    browTone = 0x281c21;
  let seed = 76;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function surface(n, m, fn, c, flip = false) {
    const coords = [],
      uv = [],
      indices = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m;
        coords.push(...fn(u, v));
        uv.push(u, v);
        if (i < n && j < m) {
          let a = j * (n + 1) + i,
            b = a + 1,
            d = a + n + 1,
            e = d + 1;
          if (flip) indices.push(a, d, b, b, d, e);
          else indices.push(a, b, d, b, e, d);
        }
      }
    let geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return mesh(head, geom, 0, 0, 0, c);
  }
  // Cross-sections from the chin up: height, half-width, depth, forward offset.
  const profile = [
    [-0.59, 0.001, 0.001, 0.33],
    [-0.561, 0.156, 0.224, 0.212],
    [-0.495, 0.283, 0.368, 0.105],
    [-0.378, 0.423, 0.447, 0.038],
    [-0.244, 0.488, 0.493, 0.013],
    [-0.112, 0.526, 0.529, -0.008],
    [0.05, 0.534, 0.551, -0.018],
    [0.25, 0.532, 0.548, -0.019],
    [0.416, 0.491, 0.504, -0.026],
    [0.56, 0.396, 0.413, -0.036],
    [0.657, 0.239, 0.262, -0.041],
    [0.7, 0.001, 0.001, -0.05],
  ];
  function radial(y) {
    let i = 0;
    while (i < profile.length - 2 && profile[i + 1][0] < y) i++;
    const a = profile[i],
      b = profile[i + 1],
      l = profile[Math.max(i - 1, 0)],
      r = profile[Math.min(i + 2, profile.length - 1)],
      d = b[0] - a[0],
      t = sat((y - a[0]) / d);
    return [1, 2, 3].map(
      (k) =>
        a[k] +
        (b[k] - a[k]) * smooth(t) +
        d *
          t *
          (1 - t) *
          (((1 - t) * (b[k] - l[k])) / (b[0] - l[0]) -
            (t * (r[k] - a[k])) / (r[0] - a[0])),
    );
  }
  function xyz(a, y) {
    const [w, d, z] = radial(y),
      x = w * Math.sin(a),
      f = Math.cos(a),
      ax = Math.abs(x);
    let zz = z + d * f * (f > 0 ? 1 + 0.27 * Math.sin(a) ** 2 : 1);
    if (f > 0)
      zz +=
        smooth(f * 2) *
        (0.016 * gauss((ax - 0.32) / 0.13) * gauss((y + 0.124) / 0.096) -
          0.024 * gauss((ax - 0.211) / 0.121) * gauss((y - 0.007) / 0.067) +
          0.014 * gauss((ax - 0.176) / 0.139) * gauss((y - 0.107) / 0.054) +
          0.023 * gauss(x / 0.19) * gauss((y + 0.315) / 0.13) +
          0.027 * gauss(x / 0.16) * gauss((y + 0.48) / 0.063) +
          0.083 * gauss(x / 0.068) * gauss((y + 0.076) / 0.174) +
          0.071 * gauss(x / 0.078) * gauss((y + 0.165) / 0.06) +
          0.046 * gauss((ax - 0.081) / 0.039) * gauss((y + 0.18) / 0.035));
    return [x, y, zz];
  }
  const front = (x, y) =>
    xyz(Math.asin(Math.min(0.999, Math.max(-0.999, x / radial(y)[0]))), y)[2];
  function on(x, y, h = 0.006) {
    return [x, y, front(x, y) + h];
  }
  // Give the center of the face more of the existing texture and mesh budget.
  function faceAngle(u) {
    const t = 2 * u - 1;
    return pi * t * (0.5 + 0.5 * t * t);
  }

  // Fade the mustache into the jaw through a narrower strip beside each lip.
  // These densities share a pigment and overlap without double darkening.
  function facialHair(x, y, column) {
    const jaw =
      smooth((column.edge - y + 0.061) / 0.135) *
      column.side *
      (0.19 + 0.55 * smooth((-y - 0.235) / 0.31) + column.sideburn);
    if (!column.front || y > -0.2 || y < -0.5 || x > 0.34) return jaw;
    const line = -0.251 - 0.041 * smooth((x - 0.036) / 0.17) - 0.007 * gauss(x / 0.026);
    const mustache =
      0.65 * smooth((0.033 - Math.abs(y - line)) / 0.02) * smooth((0.245 - x) / 0.058);
    const bridge =
      gauss((x - 0.206 - 0.027 * smooth((-y - 0.3) / 0.107)) / 0.036) *
      smooth((-y - 0.257) / 0.048) *
      smooth((y + 0.478) / 0.105);
    const tuft = 0.75 * gauss(x / 0.058) * gauss((y + 0.394) / 0.022);
    return Math.max(mustache, tuft, jaw + (1 - jaw) * bridge * 0.56);
  }
  const tex = canvas(lite ? 512 : 1024, lite ? 256 : 512, (g, W, H) => {
    const im = g.createImageData(W, H);
    const columns = Array.from({ length: W }, (_, i) => {
      const angle = faceAngle((i + 0.5) / W),
        a = Math.abs(angle);
      return {
        sin: Math.sin(angle),
        edge:
          -0.458 + 0.246 * smooth((a - 0.28) / 0.65) + 0.271 * smooth((a - 0.94) / 0.45),
        side: smooth((1.85 - a) / 0.19),
        sideburn: 0.285 * smooth((a - 0.94) / 0.43),
        front: smooth((1.33 - a) * 3),
      };
    });
    const widths = new Float32Array(H);
    for (let j = 0; j < H; j++) {
      const y = 0.7 - (1.29 * (j + 0.5)) / H,
        [w] = radial(y);
      widths[j] = w;
      const blush = gauss((y + 0.135) / 0.087),
        sockets = gauss((y - 0.006) / 0.093);
      const lipMark = gauss((y + 0.397) / 0.011),
        templeMark = gauss((y - 0.278) / 0.009);
      const nose = gauss((y + 0.209) / 0.018);
      for (let i = 0; i < W; i++) {
        const col = columns[i],
          dx = w * col.sin,
          x = Math.abs(dx);
        const hair = facialHair(x, y, col);
        const cheek = gauss((x - 0.32) / 0.123) * blush * col.front;
        const value = sat(
          hair +
            col.front *
              (0.155 * gauss((x - 0.21) / 0.154) * sockets +
                0.39 *
                  (gauss((dx + 0.107) / 0.012) * lipMark +
                    gauss((dx - 0.299) / 0.009) * templeMark) +
                0.11 * gauss(x / 0.112) * nose),
        );
        const d = (i + j * W) * 4;
        im.data[d] = 231 - 201 * value + 3 * cheek;
        im.data[d + 1] = 172 - 148 * value - 15 * cheek;
        im.data[d + 2] = 136 - 109 * value - 12 * cheek;
        im.data[d + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    g.lineWidth = W / 1024;
    g.strokeStyle = "rgb(38,24,33)";
    for (let i = 0; i < 9800; i++) {
      const u = W * (0.115 + 0.77 * rnd()),
        y = -0.58 + rnd() * 0.65;
      const v = ((0.7 - y) / 1.29) * H;
      const col = columns[Math.floor(u)],
        x = widths[Math.floor(v)] * col.sin;
      const hair = facialHair(Math.abs(x), y, col);
      if (hair < 0.04) continue;
      const slope = y > -0.31 && Math.abs(x) < 0.205 ? 0.85 : -0.24;
      g.globalAlpha = (0.16 + 0.36 * rnd()) * Math.min(1, hair * 3);
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(u + (Math.sign(x) * slope * W) / 512, v + ((1 + 2.6 * rnd()) * H) / 512);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  surface(
    lite ? 66 : 114,
    lite ? 54 : 86,
    (u, v) => xyz(faceAngle(u), -0.59 + 1.29 * v),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.78 }),
  );
  function sweep(points, width, height, col) {
    const c = new T.CatmullRomCurve3(points.map((p) => V(...p))),
      L = points.length - 1;
    return surface(
      10,
      26,
      (u, v) => {
        const p = c.getPoint(v),
          dir = c.getTangent(v),
          n = V(-dir.y, dir.x, 0).normalize(),
          z = dir.clone().cross(n);
        const i = Math.min(L - 1, Math.floor(v * L)),
          r = T.MathUtils.lerp(width[i], width[i + 1], smooth(v * L - i));
        return p
          .addScaledVector(n, r * Math.cos(2 * pi * u))
          .addScaledVector(z, r * height * Math.sin(2 * pi * u))
          .toArray();
      },
      col,
    );
  }
  // Both eyes use the same catchlight direction. Map the iris in face space
  // so that the corners taper without stretching the iris or the highlights.
  const iris = canvas(lite ? 128 : 256, lite ? 80 : 160, (g, w, h) => {
    g.scale(w / 256, h / 160);
    const disc = (x, y, r, fill) => {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * pi);
      g.fillStyle = fill;
      g.fill();
    };
    g.fillStyle = "#fff0df";
    g.fillRect(0, 0, 256, 160);
    const brown = g.createRadialGradient(128, 99, 22, 128, 80, 65);
    brown.addColorStop(0, "#ae6631");
    brown.addColorStop(0.64, "#74401f");
    brown.addColorStop(0.89, "#452622");
    brown.addColorStop(1, "#241623");
    disc(128, 80, 70, brown);
    disc(128, 77, 42, "#191422");
    const shadow = g.createLinearGradient(0, 10, 0, 75);
    shadow.addColorStop(0, "#290f22ad");
    shadow.addColorStop(1, "#290f2200");
    g.fillStyle = shadow;
    g.fillRect(0, 0, 256, 80);
    disc(106, 54, 13, "#fffcf7");
    disc(151, 101, 5, "#ffd7ac");
  });
  const eyeMaterial = new T.MeshStandardMaterial({ map: iris, roughness: 0.48 });
  for (const s of [-1, 1]) {
    ball(head, 0.536 * s, -0.075, -0.01, 0.084, 0.159, 0.072, complexion).rotation.z =
      -s * 0.13;
    ball(head, 0.566 * s, -0.06, 0.031, 0.037, 0.106, 0.026, 0xbf735a);
    ball(head, 0.538 * s, -0.108, 0.054, 0.033, 0.052, 0.025, complexion);
    const x = 0.21 * s,
      y = 0.003;
    const eye = group(head, x, y, front(x, y));
    eyes.push(eye);
    const corner = (u) => 0.006 * s * u;
    const arch = (u) => Math.pow(Math.max(0, 1 - u * u), 0.72);
    const sclera = surface(
      lite ? 18 : 30,
      lite ? 8 : 14,
      (u, v) => {
        const dx = 2 * u - 1,
          dy = corner(dx) + arch(dx) * (0.126 * v - 0.055);
        return on(
          x + 0.124 * dx,
          y + dy,
          0.007 + 0.025 * (1 - dx * dx) * 4 * v * (1 - v),
        );
      },
      eyeMaterial,
    );
    const { position, uv } = sclera.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(
        i,
        0.5 + (position.getX(i) - x + 0.005 * s) / 0.256,
        0.5 + (position.getY(i) - y - 0.005) / 0.16,
      );
    const lid = sweep(
      Array.from({ length: 7 }, (_, i) => {
        const u = i / 3 - 1;
        return on(x + u * 0.125, y + corner(u) + 0.071 * arch(u), 0.008);
      }),
      [0.001, 0.007, 0.011, 0.012, 0.011, 0.007, 0.001],
      0.66,
      browTone,
    );
    for (const part of [sclera, lid]) {
      part.position.sub(eye.position);
      eye.add(part);
    }
    const restingLid = sweep(
      [-1, -0.5, 0, 0.5, 1].map((u) =>
        on(x + 0.109 * u, y + corner(u) - 0.024 * arch(u), 0.008),
      ),
      [0.002, 0.009, 0.011, 0.009, 0.002],
      0.66,
      browTone,
    );
    closedEyes.add(restingLid);
    sweep(
      [
        [0.068, 0.115],
        [0.131, 0.128],
        [0.224, 0.14],
        [0.286, 0.136],
        [0.357, 0.103],
        [0.401, 0.081],
      ].map(([x, y]) => on(x * s, y, 0.008)),
      [0.003, 0.025, 0.032, 0.024, 0.012, 0.001],
      0.55,
      browTone,
    );
  }
  for (const s of [-1, 1]) {
    const nostril = ball(
      head,
      ...on(s * 0.063, -0.206, 0.002),
      0.021,
      0.007,
      0.006,
      0x884738,
    );
    nostril.rotation.z = s * 0.22;
  }
  sweep(
    [
      [-0.178, -0.304],
      [-0.085, -0.316],
      [0, -0.319],
      [0.085, -0.316],
      [0.178, -0.304],
    ].map(([x, y]) => on(x, y, 0.009)),
    [0.001, 0.021, 0.022, 0.021, 0.001],
    0.74,
    0xb7615a,
  );
  sweep(
    [
      [-0.178, -0.301],
      [-0.09, -0.336],
      [0, -0.341],
      [0.09, -0.336],
      [0.178, -0.301],
    ].map(([x, y]) => on(x, y, 0.009)),
    [0.001, 0.018, 0.022, 0.018, 0.001],
    0.77,
    0xcf7a6b,
  );
  sweep(
    [
      [-0.18, -0.299],
      [-0.09, -0.319],
      [0, -0.327],
      [0.09, -0.319],
      [0.18, -0.299],
    ].map(([x, y]) => on(x, y, 0.025)),
    [0.002, 0.004, 0.006, 0.004, 0.002],
    0.82,
    0x652c37,
  );
  // Swept hair cap, with a part on the viewer's right.
  const lacquer = new T.MeshStandardMaterial({ color: 0x13121a, roughness: 0.5 });

  function hairPoint(a, v) {
    const s = Math.sin(a),
      c = Math.cos(a),
      q = Math.abs(a);
    const hairline =
      0.385 +
      0.04 * gauss((a - 0.409) / 0.39) +
      0.016 * gauss((a + 0.54) / 0.23) -
      0.11 * smooth((q - 0.585) / 0.508) -
      0.316 * smooth((q - 0.95) / 0.401) -
      0.22 * smooth((q - 1.51) / 0.87);
    const h = hairline + (0.7 - hairline) * Math.sin(pi * 0.5 * v);
    const [x, y, z] = xyz(a, h);
    const wind = smooth((a - 0.6 + 0.165 * v) / 0.15),
      front = smooth((c + 0.05) * 1.6);
    const peak = gauss((a - 0.24) / 0.63) * gauss((v - 0.297) / 0.31);
    const ridge = gauss((a - 0.67 + 0.165 * v) / 0.073) * front;
    const comb =
      a + (1.34 - 2.82 * wind) * v - 0.48 * Math.sin(v * 6.4) * (1.12 - 1.65 * wind);
    const flutes = 0.5 + 0.5 * Math.cos(34 * comb + Math.sin(4 * a + v));
    const fade = Math.pow(1 - v, 0.7);
    const lift =
      (0.032 +
        0.066 * peak +
        0.012 * front +
        0.011 * (1 - Math.pow(flutes, 3)) -
        0.021 * ridge) *
      fade;
    const round = smooth((v + 0.013) / 0.076);
    const d = lift * round - 0.017 * (1 - round);
    return [
      x + s * d - 0.05 * v,
      y +
        (0.042 + 0.049 * peak) * smooth(v * 2.9) +
        (0.14 * peak - 0.047 * ridge + 0.003 * flutes) * fade * round,
      z + d * c + 0.02 * peak,
    ];
  }
  surface(
    lite ? 110 : 222,
    lite ? 32 : 56,
    (u, v) => hairPoint((u - 0.5) * 2 * pi, v),
    lacquer,
  );
  closedEyes.visible = false;
  return { eyes, closedEyes };
}
