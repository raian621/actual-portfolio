import type { ParticleSystem } from "./particle-system";
import type RendererInterface from "./renderer-interface";
import {
  drawLine,
  getParticleCellBuckets,
  getParticlesInRadius,
} from "./utils";

export default class CanvasRenderer implements RendererInterface {
  particleSystemRef: ParticleSystem;
  context: OffscreenCanvasRenderingContext2D;
  width: number;
  height: number;

  constructor(particleSystemRef: ParticleSystem) {
    this.particleSystemRef = particleSystemRef;
    this.context = particleSystemRef.canvas.getContext("2d")!;
    this.context.imageSmoothingEnabled = true;
    this.width = particleSystemRef.width;
    this.height = particleSystemRef.height;
  }

  startRenderLoop() {
    let prevTime = performance.now();
    let lastStatsReport = prevTime;

    const renderHelper = (currTime: number) => {
      const delta = (currTime - prevTime) / 1000;
      prevTime = currTime;

      if (!this.particleSystemRef.wait) {
        this.particleSystemRef.update(delta);
        this._renderFrame();
      }

      if (currTime - lastStatsReport >= 250 && delta > 0) {
        lastStatsReport = currTime;
        postMessage({
          payloadType: "stats",
          payload: {
            fps: Math.round(1 / delta),
            particleCount: this.particleSystemRef.particles.length,
          },
        });
      }

      if (this.particleSystemRef.shouldStop) {
        this.particleSystemRef.shouldStop = false;
        return;
      }
      requestAnimationFrame(renderHelper);
    };

    requestAnimationFrame(renderHelper);
  }

  stopRenderLoop() {
    this.particleSystemRef.shouldStop = true;
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  _renderFrame() {
    this.context.clearRect(
      0,
      0,
      this.particleSystemRef.canvas.width,
      this.particleSystemRef.canvas.height,
    );
    this._renderLines();
    this._renderParticles();
  }

  _renderLines() {
    const particleCellBuckets = getParticleCellBuckets(
      this.particleSystemRef.particles,
      this.particleSystemRef.minLinkDist,
      this.width,
      this.height,
    );

    this.particleSystemRef.particles.forEach((u) => {
      getParticlesInRadius(
        u,
        particleCellBuckets,
        this.particleSystemRef.minLinkDist,
        this.particleSystemRef.minLinkDistSquared,
      ).forEach((v) => {
        const { x: ux, y: uy } = u.position;
        const { x: vx, y: vy } = v.position;
        const dx = ux - vx;
        const dy = uy - vy;

        const strength =
          (this.particleSystemRef.minLinkDistSquared - (dx * dx + dy * dy)) /
          this.particleSystemRef.minLinkDistSquared;

        drawLine(
          this.context,
          u.position,
          v.position,
          `hsl(100, 0%, 50%, ${strength})`,
          2,
        );
      });
    });
  }

  _renderParticles() {
    this.particleSystemRef.particles.forEach((p) => {
      this.context.beginPath();
      this.context.fillStyle = `hsl(${
        p.position.y / this.particleSystemRef.canvas.height
      }turn, 100%, 50%)`;

      this.context.arc(p.position.x, p.position.y, p.radius, 0, 2 * Math.PI);
      this.context.fill();
    });
  }
}
