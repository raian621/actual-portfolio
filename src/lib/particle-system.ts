import { drawLine } from "./draw2d";
import { Particle } from "./particle";

const DEFAULT_MAX_PARTICLES = 1000;

export type RenderingBackend = "canvas2d" | "webgl2";

export type ParticleConfig = {
  particleSystemParameters: ParticleSystemParameters;
  renderingBackend: RenderingBackend;
};

export type ParticleSystemParameters = {
  minLinkDistance: number;
  maxSpeed: number;
  radius: number;
  density: number;
  maxParticles: number;
};

class ParticleSystem {
  canvas: OffscreenCanvas;
  context: OffscreenCanvasRenderingContext2D;
  density: number;
  height: number;
  maxParticles: number;
  maxSpeed: number;
  maxScreenSpeed: number;
  minLinkDistSquared: number;
  minLinkDist: number;
  particles: Particle[];
  radius: number;
  wait: boolean;
  width: number;
  renderingBackend: RenderingBackend;
  shouldStop: boolean;

  constructor(
    canvas: OffscreenCanvas,
    minLinkDistance: number = 200,
    maxSpeed: number = 0.02,
    radius: number = 5,
    density: number = 0.002,
    maxParticles: number = DEFAULT_MAX_PARTICLES,
    renderingBackend: RenderingBackend = "canvas2d",
  ) {
    this.canvas = canvas;
    this.width = canvas.width;
    this.height = canvas.height;
    this.context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    this.context.imageSmoothingEnabled = true;
    this.particles = new Array<Particle>();
    this.maxParticles = maxParticles;
    this.maxSpeed = maxSpeed;
    this.maxScreenSpeed = maxSpeed * Math.min(canvas.width, canvas.height);
    this.minLinkDistSquared = minLinkDistance * minLinkDistance;
    this.minLinkDist = minLinkDistance;
    this.density = density;
    this.radius = radius;
    this.wait = false;
    this.renderingBackend = renderingBackend;
    this.shouldStop = false;
  }

  spawnParticles() {
    const particleCount = Math.min(
      this.maxParticles,
      (this.density * (this.canvas.width * this.canvas.height)) /
        (this.radius * this.radius),
    );

    for (let i = 0; i < particleCount; i++) {
      const velocity = {
        x: Math.random() - 0.5,
        y: Math.random() - 0.5,
      };
      const magnitude = Math.sqrt(
        velocity.x * velocity.x + velocity.y * velocity.y,
      );
      velocity.x /= magnitude;
      velocity.y /= magnitude;
      velocity.x *= this.maxScreenSpeed * Math.random();
      velocity.y *= this.maxScreenSpeed * Math.random();

      const particle = new Particle(
        {
          x: this.radius / 2 + Math.random() * (this.width - this.radius),
          y: this.radius / 2 + Math.random() * (this.height - this.radius),
        },
        velocity,
        this.radius,
      );

      this.particles.push(particle);
    }
  }

  update(delta: number) {
    this.particles.forEach((p) => {
      let bounces = 4;

      for (;;) {
        let wallCollision = -1;
        let minCollisionTime = delta;

        if (p.velocity.x > 0) {
          const collisionTime =
            (this.width - p.radius - p.position.x) / p.velocity.x;
          if (collisionTime >= 0 && collisionTime <= minCollisionTime) {
            minCollisionTime = collisionTime;
            wallCollision = 0;
          }
        } else if (p.velocity.x < 0) {
          const collisionTime = (p.radius - p.position.x) / p.velocity.x;
          if (collisionTime >= 0 && collisionTime <= minCollisionTime) {
            minCollisionTime = collisionTime;
            wallCollision = 1;
          }
        }

        if (p.velocity.y > 0) {
          const collisionTime =
            (this.height - p.radius - p.position.y) / p.velocity.y;
          if (collisionTime >= 0 && collisionTime <= minCollisionTime) {
            minCollisionTime = collisionTime;
            wallCollision = 2;
          }
        } else if (p.velocity.y < 0) {
          const collisionTime = (p.radius - p.position.y) / p.velocity.y;
          if (collisionTime >= 0 && collisionTime <= minCollisionTime) {
            minCollisionTime = collisionTime;
            wallCollision = 3;
          }
        }

        switch (wallCollision) {
          case 0:
            p.position.x += p.velocity.x * minCollisionTime;
            delta -= minCollisionTime;
            p.velocity.x *= -1;
            break;
          case 1:
            p.position.x += p.velocity.x * minCollisionTime;
            delta -= minCollisionTime;
            p.velocity.x *= -1;
            break;
          case 2:
            p.position.y += p.velocity.y * minCollisionTime;
            delta -= minCollisionTime;
            p.velocity.y *= -1;
            break;
          case 3:
            p.position.y += p.velocity.y * minCollisionTime;
            delta -= minCollisionTime;
            p.velocity.y *= -1;
            break;
          default:
            p.position.x += delta * p.velocity.x;
            p.position.y += delta * p.velocity.y;
        }

        if (wallCollision === -1) {
          break;
        }

        bounces--;
        if (bounces == 0) break;
      }

      // hard coded rectanglular incarceration. I'm so done with collision logic.
      if (p.position.x < 0) p.position.x = 0;
      if (p.position.y < 0) p.position.y = 0;
      if (p.position.x >= this.width) p.position.x = this.width - 1;
      if (p.position.y >= this.height) p.position.y = this.height - 1;
    });
  }

  render() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.renderLines();
    this.renderParticles();
  }

  renderParticles() {
    this.particles.forEach((p) => {
      this.context.beginPath();
      this.context.fillStyle = `hsl(${
        p.position.y / this.canvas.height
      }turn, 100%, 50%)`;

      this.context.arc(p.position.x, p.position.y, p.radius, 0, 2 * Math.PI);
      this.context.fill();
    });
  }

  renderLines() {
    const particleCellBuckets = getParticleCellBuckets(
      this.particles,
      this.minLinkDist,
      this.width,
      this.height,
    );

    this.particles.forEach((u) => {
      getParticlesInRadius(
        u,
        particleCellBuckets,
        this.minLinkDist,
        this.minLinkDistSquared,
      ).forEach((v) => {
        const { x: ux, y: uy } = u.position;
        const { x: vx, y: vy } = v.position;
        const dx = ux - vx;
        const dy = uy - vy;

        const strength =
          (this.minLinkDistSquared - (dx * dx + dy * dy)) /
          this.minLinkDistSquared;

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

  canvasRenderLoop() {
    let prevTime = performance.now();
    let lastStatsReport = prevTime;

    const renderHelper = (currTime: number) => {
      const delta = (currTime - prevTime) / 1000;
      prevTime = currTime;

      if (!this.wait) {
        this.update(delta);
        this.render();
      }

      if (currTime - lastStatsReport >= 250 && delta > 0) {
        lastStatsReport = currTime;
        postMessage({
          payloadType: "stats",
          payload: {
            fps: Math.round(1 / delta),
            particleCount: this.particles.length,
          },
        });
      }

      if (this.shouldStop) {
        this.shouldStop = false;
        return;
      }
      requestAnimationFrame(renderHelper);
    };

    requestAnimationFrame(renderHelper);
  }

  renderLoop() {
    console.log(this.renderingBackend, this.shouldStop);
    switch (this.renderingBackend) {
      case "canvas2d":
        this.canvasRenderLoop();
        break;
      case "webgl2":
        console.error("webgl2 rendering not supported yet...");
        this.shouldStop = false;
        break;
    }
  }

  resize(width: number, height: number) {
    this.wait = true;

    this.canvas.width = width;
    this.canvas.height = height;

    this.particles = this.particles.filter((p) => {
      if (p.position.x >= width) return false;
      if (p.position.y >= height) return false;

      return true;
    });

    this.width = width;
    this.height = height;

    this.wait = false;
  }

  updateConfig(config: Partial<ParticleConfig>) {
    this.wait = true;
    let shouldRespawn = false;

    const { minLinkDistance, maxSpeed, radius, density, maxParticles } =
      config.particleSystemParameters ?? {};

    if (minLinkDistance !== undefined) {
      this.minLinkDist = minLinkDistance;
      this.minLinkDistSquared = minLinkDistance * minLinkDistance;
    }

    if (maxSpeed !== undefined && maxSpeed !== this.maxSpeed) {
      const ratio = this.maxSpeed > 0 ? maxSpeed / this.maxSpeed : 1;
      this.maxSpeed = maxSpeed;
      this.maxScreenSpeed = maxSpeed * Math.min(this.width, this.height);
      this.particles.forEach((p) => {
        p.velocity.x *= ratio;
        p.velocity.y *= ratio;
      });
    }

    if (radius !== undefined && radius !== this.radius) {
      this.radius = radius;
      this.particles.forEach((p) => {
        p.radius = radius!;
      });
      shouldRespawn = true;
    }

    if (density !== undefined && density !== this.density) {
      this.density = density;
      shouldRespawn = true;
    }

    if (maxParticles !== undefined && maxParticles !== this.maxParticles) {
      this.maxParticles = maxParticles;
      shouldRespawn = true;
    }

    if (config.renderingBackend !== undefined) {
      this.renderingBackend = config.renderingBackend;
      this.shouldStop = true;
      const restartAfterStop = () => {
        console.log("hello");
        if (this.shouldStop) {
          setTimeout(restartAfterStop, 50);
        }
        this.renderLoop();
      };
      setTimeout(restartAfterStop, 50);
    }

    if (shouldRespawn) {
      this.particles = [];
      this.spawnParticles();
    }

    this.wait = false;
  }

  reset() {
    this.wait = true;
    this.particles = [];
    this.spawnParticles();
    this.wait = false;
  }
}

type CanvasDimensions = {
  width: number;
  height: number;
};

type ParticleSystemPayload =
  | {
      payloadType: "dimensions";
      payload: CanvasDimensions;
    }
  | {
      payloadType: "canvas";
      payload: OffscreenCanvas;
    }
  | {
      payloadType: "config";
      payload: Partial<ParticleConfig>;
    }
  | {
      payloadType: "reset";
    };

function getParticleCellBuckets(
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

function getParticlesInRadius(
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

function getParticleBucket(
  particle: Particle,
  minDist: number,
): [number, number] {
  const x = particle.position.x;
  const y = particle.position.y;

  return [Math.floor(x / minDist), Math.floor(y / minDist)];
}

let ps: ParticleSystem | undefined;

onmessage = (evt: MessageEvent<ParticleSystemPayload>) => {
  if (evt.data.payloadType === "dimensions") {
    const { width, height } = evt.data.payload;
    ps?.resize(width, height);
  } else if (evt.data.payloadType === "canvas") {
    ps = new ParticleSystem(evt.data.payload);
    ps.spawnParticles();
    ps.renderLoop();
  } else if (evt.data.payloadType === "config") {
    console.log(evt.data.payload);
    ps?.updateConfig(evt.data.payload);
  } else if (evt.data.payloadType === "reset") {
    ps?.reset();
  }
};
