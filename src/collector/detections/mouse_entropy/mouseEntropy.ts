let moveCount = 0;
let directionChanges = 0;
let lastDx = 0;
let lastDy = 0;
let lastX = 0;
let lastY = 0;
let listening = false;

export function enableMouseTracking(): void {
  if (listening) return;
  listening = true;

  document.addEventListener('mousemove', (e: MouseEvent) => {
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;

    if (moveCount > 0) {
      const dot = dx * lastDx + dy * lastDy;
      if (dot < 0) directionChanges++;
    }

    lastX = e.clientX;
    lastY = e.clientY;
    lastDx = dx;
    lastDy = dy;
    moveCount++;
  });
}

export default async function mouseEntropy(): Promise<boolean> {
  // Zero movement = bot
  if (moveCount === 0) return true;

  // Less than 3 events = probably just programmatic
  if (moveCount < 3) return true;

  // Only flag if ZERO direction changes with many events
  // (perfectly straight line movement = automation)
  if (moveCount >= 20 && directionChanges === 0) return true;

  return false;
}
