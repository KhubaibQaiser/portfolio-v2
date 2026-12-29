import * as T from "three";
export function likeness(head, { mesh, canvas, group, ball, solid, lite, V, pi }) {
  const sat = (x) => Math.min(1, Math.max(0, x)),
    smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x)),
    gauss = (x) => Math.exp(-x * x);
  const eyes = [],
    complexion = 0xe2a075,
    browTone = 0x251922,
    beardTone = 0x312028;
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
  const profile = [
    [-0.59, 0.003, 0.087, 0.21],
    [-0.558, 0.192, 0.319, 0.065],
    [-0.487, 0.357, 0.415, -0.005],
    [-0.355, 0.498, 0.478, -0.018],
    [-0.196, 0.57, 0.525, -0.013],
    [-0.085, 0.586, 0.532, -0.016],
    [0.074, 0.593, 0.551, -0.022],
    [0.28, 0.59, 0.55, -0.027],
    [0.438, 0.553, 0.505, -0.039],
    [0.57, 0.449, 0.415, -0.042],
    [0.667, 0.266, 0.23, -0.05],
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
        (0.024 * gauss((ax - 0.317) / 0.135) * gauss((y + 0.155) / 0.09) -
          0.02 * gauss((ax - 0.223) / 0.118) * gauss((y + 0.013) / 0.073) +
          0.03 * gauss(x / 0.19) * gauss((y + 0.315) / 0.16) +
          0.065 * gauss(x / 0.06) * gauss((y + 0.09) / 0.17) +
          0.069 * gauss(x / 0.079) * gauss((y + 0.164) / 0.053) +
          0.032 * gauss((ax - 0.065) / 0.034) * gauss((y + 0.185) / 0.026));
    return [x, y, zz];
  }
  const front = (x, y) =>
    xyz(Math.asin(Math.min(0.999, Math.max(-0.999, x / radial(y)[0]))), y)[2];
  function on(x, y, h = 0.006) {
    return [x, y, front(x, y) + h];
  }
  // Fine procedural beard shading, stronger at the chin than at the cheek.
  let tex = canvas(lite ? 512 : 1024, lite ? 256 : 512, (g, W, H) => {
    let im = g.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      const y = 0.7 - (1.29 * j) / H,
        [w] = radial(y);
      for (let i = 0; i < W; i++) {
        const a = Math.abs(i / W - 0.5) * 2 * pi,
          x = Math.abs(w * Math.sin(a));
        const edge =
          -0.39 + 0.177 * smooth((a - 0.28) / 0.71) + 0.283 * smooth((a - 0.92) / 0.51);
        const jaw = smooth((edge - y + 0.036) / 0.1) * smooth((1.87 - a) / 0.22);
        const goatee =
          gauss(x / 0.067) * gauss((y + 0.393) / 0.028) * smooth((1 - a) * 4);
        const cheek =
          gauss((x - 0.33) / 0.126) * gauss((y + 0.145) / 0.087) * smooth((1.3 - a) * 3);
        const socket =
          gauss((x - 0.218) / 0.166) * gauss((y - 0.018) / 0.1) * smooth((1.3 - a) * 3);
        const value = sat(
          jaw *
            (0.43 +
              0.34 * smooth((-y - 0.27) / 0.23) +
              0.29 * smooth((a - 1.02) / 0.35)) +
            0.69 * goatee +
            socket * 0.11,
        );
        const d = (i + j * W) * 4;
        im.data[d] = 224 - 185 * value + 5 * cheek;
        im.data[d + 1] = 160 - 132 * value - 19 * cheek;
        im.data[d + 2] = 117 - 86 * value - 15 * cheek;
        im.data[d + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    for (let m = 0; m < 6400; m++) {
      let a = (rnd() - 0.5) * 3.53,
        y = -0.58 + rnd() * 0.66,
        s = Math.abs(a);
      if (
        y >
        -0.41 +
          0.177 * smooth((s - 0.28) / 0.71) +
          0.283 * smooth((s - 0.92) / 0.51) +
          rnd() * 0.035
      )
        continue;
      g.fillStyle = "rgba(35,24,34," + (0.15 + rnd() * 0.39) + ")";
      g.fillRect(
        (0.5 + a / (2 * pi)) * W,
        ((0.7 - y) * H) / 1.29,
        1 + rnd(),
        1.5 + rnd() * 2.1,
      );
    }
  });
  surface(
    lite ? 66 : 114,
    lite ? 54 : 86,
    (u, v) => xyz((u - 0.5) * 2 * pi, -0.59 + 1.29 * v),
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
  for (const s of [-1, 1]) {
    ball(head, 0.583 * s, -0.058, -0.014, 0.092, 0.143, 0.079, complexion).rotation.z =
      -s * 0.16;
    ball(head, 0.622 * s, -0.05, 0.035, 0.038, 0.092, 0.024, 0xb96650);
    ball(head, 0.593 * s, -0.089, 0.052, 0.034, 0.044, 0.028, complexion);
    const x = 0.225 * s,
      y = -0.032,
      eye = group(head, x, y, front(x, y) - 0.005);
    eyes.push(eye);
    eye.rotation.y = s * 0.181;
    eye.rotation.z = s * 0.05;
    ball(eye, 0, 0, 0, 0.121, 0.092, 0.038, 0xffe5ca);
    ball(eye, -0.006 * s, 0, 0.023, 0.087, 0.091, 0.037, 0x2c1820);
    ball(eye, -0.006 * s, -0.004, 0.033, 0.077, 0.079, 0.035, 0x733b20);
    ball(eye, -0.006 * s, 0.006, 0.046, 0.059, 0.062, 0.027, 0x150f19);
    ball(eye, -0.028, 0.039, 0.071, 0.019, 0.019, 0.009, solid(0xfff7ef));
    ball(eye, 0.029, -0.027, 0.066, 0.008, 0.008, 0.005, solid(0xffd9a9));
    const lidLine = sweep(
      [
        [0.103, -0.026],
        [0.144, 0.035],
        [0.224, 0.063],
        [0.308, 0.045],
        [0.365, -0.024],
      ].map(([x, y]) => on(x * s, y, 0.019)),
      [0.002, 0.011, 0.015, 0.013, 0.001],
      0.69,
      browTone,
    );
    lidLine.position.sub(eye.position);
    lidLine.position.applyQuaternion(eye.quaternion.clone().invert());
    lidLine.quaternion.copy(eye.quaternion).invert();
    eye.add(lidLine);
    sweep(
      [
        [0.079, 0.116],
        [0.148, 0.127],
        [0.241, 0.15],
        [0.317, 0.141],
        [0.405, 0.093],
      ].map(([x, y]) => on(x * s, y, 0.009)),
      [0.007, 0.027, 0.033, 0.023, 0.001],
      0.61,
      browTone,
    );
  }
  // Nose bridge and softly tapered wings.

  for (let s of [-1, 1]) {
    ball(head, ...on(s * 0.051, -0.201, 0.002), 0.014, 0.006, 0.006, 0x945342);
    sweep(
      [
        [-0.002, -0.254],
        [0.055, -0.246],
        [0.113, -0.25],
        [0.176, -0.268],
        [0.198, -0.29],
      ].map(([x, y]) => on(x * s, y, 0.008)),
      [0.013, 0.022, 0.02, 0.016, 0.001],
      0.7,
      beardTone,
    );
  }
  sweep(
    [
      on(-0.141, -0.282),
      on(-0.076, -0.304),
      on(0, -0.313),
      on(0.076, -0.303),
      on(0.144, -0.279),
    ],
    [0.001, 0.016, 0.019, 0.016, 0.001],
    0.92,
    0xc77665,
  );
  sweep(
    [
      on(-0.146, -0.277, 0.018),
      on(-0.075, -0.297, 0.021),
      on(0, -0.297, 0.024),
      on(0.081, -0.294, 0.021),
      on(0.146, -0.274, 0.018),
    ],
    [0.003, 0.006, 0.007, 0.006, 0.002],
    0.8,
    0x5c2b32,
  );
  sweep(
    [on(-0.058, -0.38), on(0, -0.377), on(0.058, -0.38)],
    [0.001, 0.012, 0.001],
    0.55,
    beardTone,
  );
  // Swept hair cap, with a part on the viewer's right.
  const lacquer = new T.MeshStandardMaterial({ color: 0x14121a, roughness: 0.47 });

  function hairPoint(a, v) {
    const s = Math.sin(a),
      c = Math.cos(a),
      q = Math.abs(a);
    const hairline =
      0.346 +
      0.073 * gauss((a - 0.27) / 0.5) -
      0.156 * smooth((q - 0.52) / 0.54) -
      0.298 * smooth((q - 1.04) / 0.39) -
      0.24 * smooth((q - 1.51) / 0.87);
    const h = hairline + (0.7 - hairline) * Math.sin(pi * 0.5 * v);
    const [x, y, z] = xyz(a, h);
    const wind = smooth((a - 0.62) / 0.18),
      front = smooth((c + 0.05) * 1.6);
    const peak = gauss((a - 0.11) / 0.65) * gauss((v - 0.265) / 0.32);
    const ridge = gauss((a - 0.653) / 0.042) * front;
    const comb = a + (0.58 - 1.19 * wind) * v - 0.39 * Math.sin(v * 5.6) * (0.78 - wind);
    const flutes = 0.5 + 0.5 * Math.cos(34 * comb + Math.sin(4 * a + v));
    const fade = Math.pow(1 - v, 0.7);
    const lift =
      (0.047 +
        0.096 * peak +
        0.021 * front +
        0.013 * (1 - Math.pow(flutes, 3)) -
        0.026 * ridge) *
      fade;
    const round = smooth((v + 0.013) / 0.076);
    const d = lift * round - 0.017 * (1 - round);
    return [
      x + s * d - 0.05 * v,
      y +
        (0.072 + 0.05 * peak) * smooth(v * 2.9) +
        (0.115 * peak - 0.042 * ridge + 0.003 * flutes) * fade * round,
      z + d * c + 0.02 * peak,
    ];
  }
  surface(
    lite ? 110 : 222,
    lite ? 32 : 56,
    (u, v) => hairPoint((u - 0.5) * 2 * pi, v),
    lacquer,
  );
  return eyes;
}
