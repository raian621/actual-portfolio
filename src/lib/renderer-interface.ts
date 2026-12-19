import type { ParticleSystem } from "./particle-system";

export default interface RendererInterface {
  particleSystemRef: ParticleSystem;

  startRenderLoop(): void;
  stopRenderLoop(): void;
  resize(width: number, height: number): void;
}
