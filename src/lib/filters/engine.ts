export type FilterType = 
  | 'none' 
  | 'beauty' 
  | 'glow' 
  | 'hearts' 
  | 'bunny' 
  | 'cat' 
  | 'vintage' 
  | 'bw';

export interface FilterSettings {
  filter: FilterType;
  intensity: number; // 0 to 100
  brightness: number; // 0 to 100 (50 is neutral)
}

export class VideoFilterProcessor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private video: HTMLVideoElement | null = null;
  private animationId: number | null = null;
  private settings: FilterSettings = { filter: 'beauty', intensity: 70, brightness: 55 };
  private heartParticles: Array<{ x: number; y: number; size: number; speedY: number; opacity: number }> = [];

  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.initHearts();
  }

  private initHearts() {
    this.heartParticles = Array.from({ length: 18 }, () => ({
      x: Math.random() * 400,
      y: Math.random() * 600,
      size: 14 + Math.random() * 18,
      speedY: 1 + Math.random() * 2,
      opacity: 0.3 + Math.random() * 0.6,
    }));
  }

  public setSettings(newSettings: Partial<FilterSettings>) {
    this.settings = { ...this.settings, ...newSettings };
  }

  public start(videoElement: HTMLVideoElement): MediaStream {
    this.video = videoElement;
    this.canvas.width = videoElement.videoWidth || 640;
    this.canvas.height = videoElement.videoHeight || 480;

    const render = () => {
      if (this.video && !this.video.paused && !this.video.ended && this.ctx) {
        if (this.canvas.width !== this.video.videoWidth && this.video.videoWidth > 0) {
          this.canvas.width = this.video.videoWidth;
          this.canvas.height = this.video.videoHeight;
        }

        const width = this.canvas.width;
        const height = this.canvas.height;

        this.ctx.save();
        // Base camera render
        this.ctx.drawImage(this.video, 0, 0, width, height);

        // Brightness & Exposure adjustments
        const brightVal = (this.settings.brightness - 50) * 1.2;
        if (brightVal !== 0) {
          this.ctx.fillStyle = brightVal > 0 ? `rgba(255, 255, 255, ${brightVal / 100})` : `rgba(0, 0, 0, ${Math.abs(brightVal) / 100})`;
          this.ctx.fillRect(0, 0, width, height);
        }

        // Apply filter types
        const strength = this.settings.intensity / 100;

        switch (this.settings.filter) {
          case 'beauty':
          case 'glow': {
            // Soft-focus beauty blur blend
            this.ctx.globalAlpha = strength * 0.45;
            this.ctx.filter = `blur(${Math.round(strength * 8)}px) brightness(1.08) contrast(0.95)`;
            this.ctx.drawImage(this.canvas, 0, 0, width, height);
            this.ctx.filter = 'none';

            // Delicate pink tint for warmth
            this.ctx.fillStyle = `rgba(255, 192, 203, ${strength * 0.12})`;
            this.ctx.fillRect(0, 0, width, height);
            break;
          }
          case 'vintage': {
            this.ctx.globalCompositeOperation = 'overlay';
            this.ctx.fillStyle = `rgba(240, 200, 150, ${strength * 0.4})`;
            this.ctx.fillRect(0, 0, width, height);
            this.ctx.globalCompositeOperation = 'source-over';
            break;
          }
          case 'bw': {
            this.ctx.filter = `grayscale(${strength * 100}%) contrast(${100 + strength * 20}%)`;
            this.ctx.drawImage(this.canvas, 0, 0, width, height);
            this.ctx.filter = 'none';
            break;
          }
          case 'hearts': {
            // Gentle romantic floating hearts
            this.ctx.fillStyle = 'rgba(255, 105, 180, 0.85)';
            this.heartParticles.forEach((p) => {
              p.y -= p.speedY;
              if (p.y < -30) {
                p.y = height + 20;
                p.x = Math.random() * width;
              }
              this.drawHeart(this.ctx!, p.x, p.y, p.size, p.opacity * strength);
            });
            break;
          }
          case 'bunny': {
            this.drawEars(this.ctx, width / 2, height * 0.18, 45 * strength, '#fff0f5', '#ffb6c1');
            break;
          }
          case 'cat': {
            this.drawCatEars(this.ctx, width / 2, height * 0.22, 40 * strength);
            break;
          }
          default:
            break;
        }

        this.ctx.restore();
      }
      this.animationId = requestAnimationFrame(render);
    };

    this.animationId = requestAnimationFrame(render);
    return this.canvas.captureStream(30);
  }

  private drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x - size / 2, y + (size + topCurveHeight) / 2, x, y + (size + topCurveHeight) / 2, x, y + size);
    ctx.bezierCurveTo(x, y + (size + topCurveHeight) / 2, x + size / 2, y + (size + topCurveHeight) / 2, x + size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
    ctx.closePath();
    ctx.fillStyle = '#ff69b4';
    ctx.fill();
    ctx.restore();
  }

  private drawEars(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, outerColor: string, innerColor: string) {
    [-r * 1.5, r * 1.5].forEach((offset) => {
      ctx.save();
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.ellipse(cx + offset, cy, r * 0.5, r * 1.6, offset < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = innerColor;
      ctx.beginPath();
      ctx.ellipse(cx + offset, cy + r * 0.2, r * 0.28, r * 1.1, offset < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  private drawCatEars(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
    [-size * 1.6, size * 1.6].forEach((offset) => {
      ctx.save();
      ctx.fillStyle = '#fce4ec';
      ctx.beginPath();
      ctx.moveTo(cx + offset - size * 0.6, cy + size * 0.5);
      ctx.lineTo(cx + offset, cy - size * 1.1);
      ctx.lineTo(cx + offset + size * 0.6, cy + size * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f48fb1';
      ctx.beginPath();
      ctx.moveTo(cx + offset - size * 0.35, cy + size * 0.4);
      ctx.lineTo(cx + offset, cy - size * 0.7);
      ctx.lineTo(cx + offset + size * 0.35, cy + size * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  public stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

