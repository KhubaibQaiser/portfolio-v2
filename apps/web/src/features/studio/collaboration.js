import { agents } from "./data";

// Scripted design examples, never live requests to the providers.
const examples = [
  [
    "How can we make search feel faster?",
    "Cache the last few searches.",
    "Cache results per user. Cancel stale requests.",
  ],
  [
    "How should we test this form?",
    "Start with the happy path.",
    "Also test retries and double submissions.",
  ],
  [
    "What if a reply takes a few seconds?",
    "Show a spinner until it arrives.",
    "Stream the reply. Let people stop it.",
  ],
  [
    "What if the connection drops?",
    "Retry the save in the background.",
    "Keep a local draft. Show when it syncs.",
  ],
];
const turnSeconds = 3.5;
export function deskSession({ bots, me, desktop, ball, solid }, caption) {
  const packet = ball(desktop, 0, 0, 0, 0.073, 0.073, 0.073, solid(0x80efd6));
  packet.visible = false;
  const speaker = document.createElement("b"),
    line = document.createElement("span");
  caption.replaceChildren(speaker, line);
  let start = 0,
    first = 0,
    active = false,
    previous = -1;
  function begin(clock, index) {
    start = clock;
    first = index;
  }
  function advance() {
    start -= turnSeconds;
  }
  function display(current) {
    const hide = !active || (current !== 0 && current !== 2 && current !== 3);
    if (caption.hidden !== hide) caption.hidden = hide;
  }
  function update(clock, working, current) {
    active = working;
    const t = (clock - start) / turnSeconds;
    const beat = Math.floor(t);
    const turn = beat % 3;
    const index = (first + Math.floor(beat / 3)) % bots.length;
    const f = t - beat;
    const bot = bots[index].b;
    const side = Math.sign(bot.position.x);
    const suggest = working && turn === 1;
    const respond = working && turn === 2;
    if (working && previous !== index * 3 + turn) {
      previous = index * 3 + turn;
      speaker.textContent =
        "Design review · " +
        (suggest ? agents[index][0] : turn === 0 ? "Khubaib" : "Khubaib’s decision");
      line.textContent = examples[index][turn];
    }
    display(current);
    // A request goes from the laptop to a companion. The suggestion returns
    // to Khubaib, who nods and resumes typing before the next task.
    packet.visible = working && turn !== 2 && f > 0.54 && f < 0.98;
    if (packet.visible) {
      const a = (f - 0.54) / 0.44;
      const k = suggest ? 1 - a : a;
      packet.position.set(
        bot.position.x * k,
        0.6 + 0.45 * Math.sin(Math.PI * a) + 0.15 * k,
        0.15 + k * bot.position.z,
      );
    }
    if (suggest) me.head.rotation.y = -side * 0.59 * Math.sin(f * Math.PI);
    if (respond && f < 0.38) me.head.rotation.x += 0.21 * Math.sin((f / 0.38) * Math.PI);
    bots.forEach(({ b, y, eyes, hands }, j) => {
      const talking = suggest && index === j;
      const lift = talking ? Math.sin(Math.PI * f) : 0;
      const blink = (clock + 0.91 * j + 0.5) % 3.9;
      for (const eye of eyes) eye.scale.y = 0.043 * (blink > 0.11 ? 1 : 0.14);
      const facing = Math.sign(b.position.x);
      b.position.y = y + 0.02 * (1 + Math.cos(2.8 * clock + j)) + 0.17 * lift;
      b.rotation.y = working
        ? -facing * (0.34 + 0.48 * lift)
        : 0.24 + 0.28 * Math.sin(clock * 0.95 + j);
      b.rotation.z = 0.06 * Math.sin(clock * 2 + j) + lift * 0.12 * Math.sin(clock * 9);
      hands.forEach((hand, i) => {
        const sign = i ? 1 : -1;
        const wave = sign === -facing ? lift : 0;
        hand.position.y = 0.159 + 0.15 * wave;
        hand.rotation.z = sign * (0.31 + wave * (1.83 + 0.42 * Math.sin(clock * 12)));
      });
    });
    return suggest;
  }
  return { begin, advance, update, display };
}
