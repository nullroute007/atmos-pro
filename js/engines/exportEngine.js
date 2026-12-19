/**
 * ATMOS PRO — 1080x1350 Glassmorphic Weather Snapshot Exporter
 * Supports PNG download and native Web Share (navigator.share).
 */

export class ExportEngine {
  static async renderSnapshotDataUrl({ city, current, aqi, unit = 'C' }) {
    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0d1b24');
    bg.addColorStop(0.55, '#123344');
    bg.addColorStop(1, '#070e13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * 0.5, height * 0.34, 40, width * 0.5, height * 0.34, 520);
    glow.addColorStop(0, 'rgba(103, 232, 249, 0.28)');
    glow.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Frosted card
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(74, 120, width - 148, height - 240, 44);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#67e8f9';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ATMOS PRO • LIVE TELEMETRY', 132, 212);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 72px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(city?.name || 'Location', 132, 340);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.font = '500 32px Inter, sans-serif';
    ctx.fillText(city?.country || '', 132, 396);

    const tempText = current ? `${Math.round(current.temperature)}\u00B0${unit}` : '--\u00B0';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 184px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(tempText, 132, 635);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 44px Inter, sans-serif';
    ctx.fillText(current?.condition || 'Atmospheric Forecast', 132, 725);

    const aqiVal = aqi?.usAqi ?? '--';
    const windVal = current ? Math.round(current.windSpeed ?? 0) : '--';
    const humVal = current ? Math.round(current.humidity ?? 0) : '--';

    ctx.font = '500 34px Inter, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`AQI: ${aqiVal}   •   Humidity: ${humVal}%   •   Wind: ${windVal}`, 132, 895);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = '500 26px Inter, sans-serif';
    ctx.fillText('atmosweatherweb.vercel.app', 132, 1150);

    return canvas.toDataURL('image/png');
  }

  static async shareOrDownloadSnapshot(payload) {
    const dataUrl = await this.renderSnapshotDataUrl(payload);
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], `atmos-pro-${(payload.city?.name || 'weather').toLowerCase()}.png`, {
      type: 'image/png'
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `ATMOS PRO — ${payload.city?.name || 'Weather'}`,
          text: `Live weather snapshot for ${payload.city?.name || 'location'}`,
          files: [file]
        });
        return 'shared';
      } catch (err) {
        if (err?.name === 'AbortError') return 'cancelled';
      }
    }

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = file.name;
    link.click();
    return 'downloaded';
  }
}