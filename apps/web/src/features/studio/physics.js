import * as T from "three";
import { rim } from "./hoop";

const gravity = 14,
  step = 1 / 120,
  flight = 1.25;
export const arcHeight = (gravity * flight ** 2) / 2;
// Aim for the point where the ball should cross the rim on its way down.
// Match the semi-implicit gravity step used by the collision loop.
export function shotVelocity(start, end) {
  const v = end.clone().sub(start).divideScalar(flight);
  v.y += (gravity * (flight + step)) / 2;
  return v;
}
export function basketball({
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
}) {
  const pi = Math.PI;
  const home = V(-2.32, 0.36, 4.83),
    puck = group(world, home.x, home.y, home.z),
    speed = V(),
    drop = group(world);
  ball(puck, 0, 0, 0, 0.357, 0.357, 0.357, 0xfb7244);
  for (let k = 0; k < 3; k++) {
    let r = ring(puck, 0, 0, 0, 0.355, 0.014, dark);
    r.rotation.set(k === 1 ? pi / 2 : 0, k === 2 ? pi / 2 : 0, 0);
  }
  shadow(drop, 0, 0.019, 0, 1.38, 1.38, 0.95);

  // One dynamic sphere. Static shapes come from the visible meshes before batching.
  const solids = [],
    mobileShapes = [],
    scratchV = V(),
    nrm = V(),
    nearest = V(),
    tmpScale = V(),
    radius = 0.36;
  function collect(root, skip = [], dynamic = false) {
    root.updateWorldMatrix(true, true);
    function walk(o) {
      if (skip.includes(o)) return;
      if (o.isMesh && o.material.depthWrite && !o.material.transparent) {
        let g = o.geometry,
          pr = g.parameters,
          k = g.type;
        if (["BoxGeometry", "CylinderGeometry", "SphereGeometry"].includes(k)) {
          let half =
            k === "BoxGeometry"
              ? V(pr.width, pr.height, pr.depth).multiplyScalar(0.5)
              : k === "CylinderGeometry"
                ? V(
                    Math.max(pr.radiusTop, pr.radiusBottom),
                    pr.height / 2,
                    Math.max(pr.radiusTop, pr.radiusBottom),
                  )
                : o.scale.clone();
          if (half.length() > 0.16) {
            const shape = {
              o,
              cup: o.parent === cup || o.parent === deskCup ? o.parent : null,
              half,
              pos: V(),
              q: new T.Quaternion(),
              inv: new T.Quaternion(),
              kind: k,
              margin: half.length() + radius,
            };
            o.matrixWorld.decompose(shape.pos, shape.q, tmpScale);
            shape.inv.copy(shape.q).invert();
            solids.push(shape);
            if (dynamic) mobileShapes.push(shape);
          }
        }
      }
      o.children.forEach(walk);
    }
    walk(root);
  }
  for (let o of [room, bedroom, kitchen, gym, lounge, stand, dining]) collect(o);
  collect(bath, [bathDoor]);
  for (const [x, z, half] of [
    [-7.27, -3.2, V(1.01, 1.87, 0.046)],
    [-9.31, -3.12, V(1.01, 1.87, 0.046)],
    [-6.28, -3.62, V(0.04, 1.86, 0.48)],
  ]) {
    solids.push({
      pos: V(x, 1.87, z),
      kind: "BoxGeometry",
      half,
      margin: half.length() + radius,
      q: new T.Quaternion(),
      inv: new T.Quaternion(),
      door: x === -9.31,
    });
  }
  collect(desk, [chair, desktop]);
  collect(chair, [], true);
  collect(desktop, [...bots.map((v) => v.b), lid], true);
  collect(atlas, [earth]);
  const globeRadius = earth.getWorldScale(V()).x * 1.17;
  solids.push({
    kind: "SphereGeometry",
    pos: earth.getWorldPosition(V()),
    half: V().setScalar(globeRadius),
    margin: globeRadius + radius,
  });
  const dynamicBase = mobileShapes.map((s) => {
    let root = s.o;
    while (root !== chair && root !== desktop) root = root.parent;
    return {
      root,
      p: root.worldToLocal(s.pos.clone()),
      rotation: s.q
        .clone()
        .premultiply(root.getWorldQuaternion(new T.Quaternion()).invert()),
    };
  });
  function syncBodies() {
    for (let root of [chair, desktop]) root.updateWorldMatrix(true, false);
    mobileShapes.forEach((s, i) => {
      const { root, p, rotation } = dynamicBase[i];
      s.pos.copy(p).applyMatrix4(root.matrixWorld);
      s.q.copy(root.quaternion).multiply(rotation);
      s.inv.copy(s.q).invert();
    });
  }
  const hoops = { points: 0 };
  let accumulator = 0,
    armed = false;
  function recall() {
    armed = false;
    puck.position.copy(home);
    speed.setScalar(0);
    drop.position.set(home.x, 0.019, home.z);
    invalidate();
  }
  function throwBall(dx = 3.45, dz = -5.7, up = 6.4) {
    armed = true;
    speed.set(dx, up, dz);
    invalidate();
  }
  let impact = 0;
  function impulse(p, depth, normal, loss = 0.64) {
    if (depth <= 0) return;
    p.addScaledVector(normal, depth + 0.00001);
    let v = speed.dot(normal);
    if (v < 0) {
      impact = Math.max(impact, -v);
      speed.addScaledVector(normal, -v * (1 + (v < -0.56 ? loss : 0)));
      if (normal.y > 0.79) {
        let friction = Math.max(
          0,
          1 - 0.023 / Math.max(0.001, Math.hypot(speed.x, speed.z)),
        );
        speed.x *= friction;
        speed.z *= friction;
      }
    }
  }
  function collide(s, p) {
    if (s.cup && !s.cup.visible) return;
    if (s.door) s.pos.x = -9.31 + slider.position.x;
    let { half: h, kind: k } = s;
    if (s.pos.distanceToSquared(p) > s.margin * s.margin) return;
    let a = scratchV.subVectors(p, s.pos);
    if (k === "SphereGeometry") {
      let length = a.length();
      if (!length) return;
      let extent = 1 / Math.sqrt((a.x / h.x) ** 2 + (a.y / h.y) ** 2 + (a.z / h.z) ** 2);
      impulse(p, radius + extent * length - length, a.multiplyScalar(1 / length), 0.55);
      return;
    }
    a.applyQuaternion(s.inv);
    if (
      Math.abs(a.x) > h.x + radius ||
      Math.abs(a.y) > h.y + radius ||
      Math.abs(a.z) > h.z + radius
    )
      return;
    if (k === "CylinderGeometry") {
      let f = Math.min(1, h.x / (Math.hypot(a.x, a.z) || 0.001));
      nearest.set(a.x * f, T.MathUtils.clamp(a.y, -h.y, h.y), a.z * f);
    } else
      nearest.set(
        T.MathUtils.clamp(a.x, -h.x, h.x),
        T.MathUtils.clamp(a.y, -h.y, h.y),
        T.MathUtils.clamp(a.z, -h.z, h.z),
      );
    nrm.subVectors(a, nearest);
    let length = nrm.length();
    if (length >= radius || length < 0.000001) return;
    impulse(p, radius - length, nrm.multiplyScalar(1 / length).applyQuaternion(s.q));
  }
  // A hollow rim needs a ring collider. The net is flexible, so it never
  // blocks the ball. Only one downward crossing can score per launch.
  function checkRim(p, previousY) {
    const reach = radius + rim.thickness;
    if (Math.abs(p.y - rim.y) > reach) return;
    const x = p.x - rim.x,
      z = p.z - rim.z;
    const distance = Math.hypot(x, z);
    if (armed && previousY > rim.y && p.y <= rim.y && distance <= rim.radius - reach) {
      hoops.points++;
      armed = false;
    }
    if (distance === 0 || Math.abs(distance - rim.radius) >= reach) return;
    const scale = 1 - rim.radius / distance;
    nrm.set(x * scale, p.y - rim.y, z * scale);
    const length = nrm.length();
    if (length > 0) impulse(p, reach - length, nrm.normalize(), 0.52);
  }
  function bounce(dt, chairMoving, glassTravel) {
    impact = 0;
    let p = puck.position;
    if (
      speed.lengthSq() > 0 ||
      chairMoving ||
      (glassTravel > 0 && glassTravel < 1) ||
      p.distanceToSquared(me.body.position) < 2
    ) {
      syncBodies();
      const h = step;
      accumulator += Math.min(dt, 0.1);
      while (accumulator >= h) {
        accumulator -= h;
        const previousY = p.y;
        speed.y -= gravity * h;
        p.addScaledVector(speed, h);
        if (Math.abs(p.x) < 10.49 && Math.abs(p.z) < 7.2 && p.y >= 0 && p.y < radius)
          impulse(p, radius - p.y, nrm.set(0, 1, 0));
        for (const s of solids) collide(s, p);
        checkRim(p, previousY);
        for (let guestObj of [me, guest])
          if (guestObj.body.visible && guestObj.body.rotation.x === 0) {
            let a = guestObj.body.position;
            nearest.set(a.x, T.MathUtils.clamp(p.y, a.y + 0.35, a.y + 1.8), a.z);
            nrm.subVectors(p, nearest);
            let dist = nrm.length();
            if (dist > 0.001 && dist < 0.85)
              impulse(p, 0.85 - dist, nrm.normalize(), 0.55);
          }
        puck.rotation.z -= (speed.x * h) / radius;
        puck.rotation.x += (speed.z * h) / radius;
        if (p.y < -3) {
          recall();
          break;
        }
        if (speed.lengthSq() < 0.00001 && p.y >= radius - 0.001) speed.setScalar(0);
      }
    }
    drop.position.set(p.x, 0.019, p.z);
    drop.visible = p.y > 0 && Math.abs(p.x) < 10.45 && Math.abs(p.z) < 7.2;
    drop.scale.setScalar(0.7 + p.y * 0.25);
    return impact;
  }

  return { puck, hoops, speed, recall, throwBall, bounce };
}
