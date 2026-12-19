import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Particle, Vector2D } from "./particle";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Searches the grid-cell-partitioned `particleCellBuckets` collection for all
// particles within a distance of `radius` to the given `particle`.
export function getParticlesInRadius(
  particle: Particle,
  particleCellBuckets: Particle[][][],
  radius: number,
  radiusSquared: number,
): Particle[] {
  const [x, y] = getParticleBucket(particle, radius);
  const horizontalBuckets = particleCellBuckets[0].length;
  const verticalBuckets = particleCellBuckets.length;
  const candidates = [];

  for (let dy = -1; dy < 2; dy++) {
    for (let dx = -1; dx < 2; dx++) {
      const nx = x + dx;
      const ny = y + dy;

      if (
        nx < 0 ||
        ny < 0 ||
        nx >= horizontalBuckets ||
        ny >= verticalBuckets
      ) {
        continue;
      }

      candidates.push(
        ...particleCellBuckets[ny][nx].filter((v) => {
          if (v == particle) return false;

          const { x: ux, y: uy } = particle.position;
          const { x: vx, y: vy } = v.position;

          const dx = ux - vx;
          const dy = uy - vy;

          if (dx > radius || dy > radius) return false;

          return dx * dx + dy * dy < radiusSquared;
        }),
      );
    }
  }

  return candidates;
}

// Returns which cell / bucket the particle should be assigned to.
export function getParticleBucket(
  particle: Particle,
  minDist: number,
): [number, number] {
  const x = particle.position.x;
  const y = particle.position.y;

  return [Math.floor(x / minDist), Math.floor(y / minDist)];
}

// Partitions particles into buckets based on which cell each particle is
// located inside for a 2D grid with cell side lengths of `minLinkDist`
export function getParticleCellBuckets(
  particles: Particle[],
  minLinkDist: number,
  width: number,
  height: number,
) {
  const particleCells = Array.from(
    { length: Math.floor(height / minLinkDist) + 1 },
    () =>
      Array.from(
        { length: Math.floor(width / minLinkDist) + 1 },
        () => [] as Particle[],
      ),
  );
  particles.forEach((p) => {
    const [x, y] = getParticleBucket(p, minLinkDist);
    particleCells[y][x].push(p);
  });

  return particleCells;
}

export function drawLine(
  ctx: OffscreenCanvasRenderingContext2D,
  from: Vector2D,
  to: Vector2D,
  strokeStyle: string | CanvasGradient | CanvasPattern,
  thickness: number = 1,
) {
  ctx.lineWidth = thickness;
  ctx.strokeStyle = strokeStyle;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}
