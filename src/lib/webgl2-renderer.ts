import type { ParticleSystem } from "./particle-system";
import type RendererInterface from "./renderer-interface";

export default class WebGlRenderer implements RendererInterface {
  particleSystemRef: ParticleSystem;
  context: WebGL2RenderingContext;
  width: number;
  height: number;

  constructor(particleSystemRef: ParticleSystem) {
    this.particleSystemRef = particleSystemRef;
    this.context = particleSystemRef.canvas.getContext("webgl2")!;
    this.width = particleSystemRef.width;
    this.height = particleSystemRef.width;
  }

  startRenderLoop(): void {
    console.log("starting render loop");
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

  stopRenderLoop(): void {
    this.particleSystemRef.shouldStop = false;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  _renderFrame() {
    console.log("render");
    this.context.clearColor(0, 0, 0, 0);
  }
}
