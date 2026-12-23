export type Spring = {
  value: number;
  velocity: number;
  tension: number;
  friction: number;
};

// Pulls a value toward a target.
function step(s: Spring, to: number, dt: number) {
  const pull = (to - s.value) * s.tension;
  const drag = s.velocity * s.friction;

  s.velocity += (pull - drag) * dt;
  s.value += s.velocity * dt;

  return s.value;
}

export { step };
