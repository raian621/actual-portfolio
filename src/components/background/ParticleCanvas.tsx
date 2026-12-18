import { useEffect, useRef, useState } from "react";
import type {
  ParticleConfig,
  ParticleSystemParameters,
  RenderingBackend,
} from "../../lib/particle-system";
import ParticleCanvasDebugPanel from "./ParticleCanvasDebugPanel";

const DEFAULT_CONFIG: ParticleConfig = {
  particleSystemParameters: {
    minLinkDistance: 200,
    maxSpeed: 0.02,
    radius: 5,
    density: 0.002,
    maxParticles: 1000,
  },
  renderingBackend: "canvas2d",
};

export default function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const [isDebug, setIsDebug] = useState(false);
  const [config, setConfig] = useState<ParticleConfig>(DEFAULT_CONFIG);
  const initialized = useRef(false);

  useEffect(() => {
    if (!canvasRef.current || initialized.current) {
      return;
    }
    canvasRef.current.width = window.innerWidth;
    canvasRef.current.height = window.innerHeight;
    const worker = new Worker(
      new URL("../../lib/particle-system.ts", import.meta.url),
      { type: "module" },
    );
    workerRef.current = worker;

    const offscreen = canvasRef.current.transferControlToOffscreen();
    worker.postMessage({ payloadType: "canvas", payload: offscreen }, [
      offscreen,
    ]);

    initialized.current = true;

    const handleResize = () => {
      worker.postMessage({
        payloadType: "dimensions",
        payload: { width: window.innerWidth, height: window.innerHeight },
      });
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const debugParam = params.get("debug");
    setIsDebug(
      params.has("debug") && debugParam !== "false" && debugParam !== "0",
    );
  });

  const commitValue = (key: keyof ParticleSystemParameters, value: number) => {
    const rounded = Number(value.toPrecision(6));
    if (!Number.isFinite(rounded) || rounded <= 0) {
      return;
    }
    setConfig((prev: ParticleConfig) => ({
      ...prev,
      particleSystemParameters: {
        ...prev.particleSystemParameters,
        [key]: rounded,
      },
    }));
    workerRef.current?.postMessage({
      payloadType: "config",
      payload: {
        particleSystemParameters: { [key]: rounded },
      } as Partial<ParticleConfig>,
    });
  };

  const setRenderingBackend = (backend: RenderingBackend) => {
    setConfig((prev: ParticleConfig) => ({
      ...prev,
      renderingBackend: backend,
    }));
    workerRef.current?.postMessage({
      payloadType: "config",
      payload: { renderingBackend: backend } as Partial<ParticleConfig>,
    });
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
    workerRef.current?.postMessage({
      payloadType: "config",
      payload: DEFAULT_CONFIG,
    });
    workerRef.current?.postMessage({ payloadType: "reset" });
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="w-[100vdw] h-[100vdh] fixed p-0 m-0 top-0 left-0 -z-10"
      />
      {isDebug && (
        <ParticleCanvasDebugPanel
          worker={workerRef.current!}
          config={config}
          commitValue={commitValue}
          handleReset={handleReset}
          setRenderingBackend={setRenderingBackend}
        />
      )}
    </>
  );
}
