import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { ParticleConfig } from "src/lib/particle-system";

type ParticleCanvasDebugPanelProps = {
  worker: Worker;
  config: ParticleConfig;
  inputs: Record<keyof ParticleConfig, string>;
  setInputs: Dispatch<SetStateAction<Record<keyof ParticleConfig, string>>>;
  commitValue: (key: keyof ParticleConfig, value: number) => void;
  handleReset: () => void;
};

const PARAM_FIELDS: {
  key: keyof ParticleConfig & string;
  label: string;
  step: number;
}[] = [
  { key: "minLinkDistance", label: "Link Distance", step: 10 },
  { key: "maxSpeed", label: "Max Speed", step: 0.002 },
  { key: "radius", label: "Radius", step: 0.5 },
  { key: "density", label: "Density", step: 0.0002 },
  { key: "maxParticles", label: "Max Particles", step: 100 },
];

export default function ParticleCanvasDebugPanel({
  worker,
  config,
  inputs,
  setInputs,
  commitValue,
  handleReset,
}: ParticleCanvasDebugPanelProps) {
  const [stats, setStats] = useState({ fps: 0, particleCount: 0 });
  const [hideContent, setHideContent] = useState(false);

  useEffect(() => {
    const pageContent = document.getElementById("page-content");
    if (pageContent) {
      pageContent.style.display = hideContent ? "none" : "";
    }
  }, [hideContent]);

  useEffect(() => {
    worker.onmessage = (
      evt: MessageEvent<{
        payloadType: string;
        payload?: { fps: number; particleCount: number };
      }>,
    ) => {
      if (evt.data.payloadType === "stats" && evt.data.payload) {
        setStats(evt.data.payload);
      }
    };

    return () => {};
  }, []);

  const commitInput = (key: keyof ParticleConfig) => {
    const raw = inputs[key].trim();
    const parsed = Number(raw);
    if (raw === "" || !Number.isFinite(parsed) || parsed <= 0) {
      setInputs((prev) => ({ ...prev, [key]: String(config[key]) }));
      return;
    }
    commitValue(key, parsed);
  };

  const stepParam = (key: keyof ParticleConfig, delta: number) => {
    const base = Number(inputs[key]);
    const current = Number.isFinite(base) && base > 0 ? base : config[key];
    commitValue(key, current + delta);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 rounded-lg border border-slate-700 bg-slate-900/90 p-4 text-left text-xs text-white shadow-xl backdrop-blur">
      <div className="mb-3 flex items-center justify-between border-b border-slate-700 pb-2">
        <span className="font-semibold">Particle Debug</span>
        <span className="font-mono text-slate-300">
          {stats.fps} fps · {stats.particleCount} pts
        </span>
      </div>

      <div className="space-y-2">
        {PARAM_FIELDS.map(({ key, label, step }) => (
          <label key={key} className="flex items-center justify-between gap-2">
            <span>{label}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepParam(key, -step)}
                className="rounded border border-slate-600 bg-slate-800 px-1.5 py-1 font-mono text-white hover:bg-slate-700"
                aria-label={`Decrease ${label}`}
              >
                -
              </button>
              <input
                type="text"
                inputMode="decimal"
                value={inputs[key]}
                onChange={(e) =>
                  setInputs((prev) => ({ ...prev, [key]: e.target.value }))
                }
                onBlur={() => commitInput(key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    commitInput(key);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    stepParam(key, step);
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    stepParam(key, -step);
                  }
                }}
                className="w-20 rounded border border-slate-600 bg-slate-800 px-2 py-1 text-right font-mono text-white focus:border-blue-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => stepParam(key, step)}
                className="rounded border border-slate-600 bg-slate-800 px-1.5 py-1 font-mono text-white hover:bg-slate-700"
                aria-label={`Increase ${label}`}
              >
                +
              </button>
            </div>
          </label>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-700 pt-2.5">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={hideContent}
            onChange={(e) => setHideContent(e.target.checked)}
          />
          <span>Hide content</span>
        </label>
        <button
          type="button"
          onClick={handleReset}
          className="rounded bg-slate-700 px-2.5 py-1 font-medium hover:bg-slate-600"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
