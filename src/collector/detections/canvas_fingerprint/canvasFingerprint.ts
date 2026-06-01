export default async function canvasFingerprint(): Promise<boolean> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');

    if (!ctx) return true;

    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('BotDetect', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText('BotDetect', 4, 17);

    const dataUrl = canvas.toDataURL();

    // Too short = blank/empty canvas = headless bot
    if (dataUrl.length < 200) return true;

    return false;
  } catch (_) {
    return true;
  }
}
