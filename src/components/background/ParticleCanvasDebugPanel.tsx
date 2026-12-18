import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type {
  ParticleConfig,
  ParticleSystemParameters,
  RenderingBackend,
} from "src/lib/particle-system";

type ParticleCanvasDebugPanelProps = {
  worker: Worker;
  config: ParticleConfig;
  commitValue: (key: keyof ParticleSystemParameters, value: number) => void;
  handleReset: () => void;
  setRenderingBackend: (backend: RenderingBackend) => void;
};

type ScalarInputFieldProps = {
  configValue: number;
  configKey: keyof ParticleSystemParameters & string;
  label: string;
  step: number;
  commitValue: (key: keyof ParticleSystemParameters, value: number) => void;
  minValue: number;
  maxValue: number;
};

const SCALAR_FIELDS: {
  key: keyof ParticleSystemParameters & string;
  label: string;
  step: number;
  minValue: number;
  maxValue: number;
}[] = [
  {
    key: "minLinkDistance",
    label: "Link Distance",
    step: 10,
    minValue: 10,
    maxValue: 1000,
  },
  {
    key: "maxSpeed",
    label: "Max Speed",
    step: 0.002,
    minValue: 0.002,
    maxValue: 5.0,
  },
  { key: "radius", label: "Radius", step: 0.5, minValue: 0.5, maxValue: 1000 },
  {
    key: "density",
    label: "Density",
    step: 0.0002,
    minValue: 0.0002,
    maxValue: 0.01,
  },
  {
    key: "maxParticles",
    label: "Max Particles",
    step: 100,
    minValue: 100,
    maxValue: 5000,
  },
];

const DEBOUNCE_WAIT_MS = 50;

export default function ParticleCanvasDebugPanel({
  worker,
  config,
  commitValue,
  handleReset,
  setRenderingBackend,
}: ParticleCanvasDebugPanelProps) {
  const [stats, setStats] = useState({ fps: 0, particleCount: 0 });
  const [hideContent, setHideContent] = useState(false);
  const sendStats = (
    evt: MessageEvent<{
      payloadType: string;
      payload?: { fps: number; particleCount: number };
    }>,
  ) => {
    if (evt.data.payloadType === "stats" && evt.data.payload) {
      setStats(evt.data.payload);
    }
  };

  useEffect(() => {
    const pageContent = document.getElementById("page-content");
    if (pageContent) {
      pageContent.style.display = hideContent ? "none" : "";
    }
  }, [hideContent]);

  useEffect(() => {
    worker.addEventListener("message", sendStats);
    return () => {
      worker.removeEventListener("message", sendStats);
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 rounded-lg border border-slate-700 bg-slate-900/90 p-4 text-left text-xs text-white shadow-xl backdrop-blur">
      <div className="mb-3 flex items-center justify-between border-b border-slate-700 pb-2">
        <span className="font-semibold">Particle Debug</span>
        <span className="font-mono text-slate-300">
          {stats.fps} fps · {stats.particleCount} pts
        </span>
      </div>

      <div className="space-y-2">
        {SCALAR_FIELDS.map(({ key, label, step, minValue, maxValue }) => (
          <DebouncedScalarInputField
            key={key}
            label={label}
            step={step}
            configKey={key}
            configValue={config.particleSystemParameters[key]}
            commitValue={commitValue}
            minValue={minValue}
            maxValue={maxValue}
          />
        ))}
        <label className="flex items-center justify-between gap-2">
          <span>Rendering Backend</span>
          <select
            value={config.renderingBackend}
            onChange={(e) => {
              setRenderingBackend(e.target.value as RenderingBackend);
            }}
            className="rounded bg-slate-700 px-2.5 py-1 font-medium hover:bg-slate-600"
          >
            <option value="canvas2d">Canvas 2D</option>
            <option value="webgl2">WebGL2</option>
          </select>
        </label>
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

function DebouncedScalarInputField({
  configKey,
  configValue,
  label,
  step,
  minValue,
  maxValue,
  commitValue,
}: ScalarInputFieldProps) {
  const lastCommitTime = useRef(performance.now());
  const [inputValue, setInputValue] = useState(configValue);

  useEffect(() => {
    setInputValue(configValue);
  }, [configValue]);

  const handleUpdate = (e: ChangeEvent<HTMLInputElement>) => {
    setInputValue(parseFloat(e.target.value));
    const currTime = performance.now();

    if (currTime - lastCommitTime.current < DEBOUNCE_WAIT_MS) {
      // TODO: add some kind of deferred update instead of just returning
      // silently without doing anything
      return;
    }

    commitValue(configKey, inputValue);
    lastCommitTime.current = currTime;
  };

  return (
    <label className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <div className="flex items-center gap-1">
        <output htmlFor={configKey}>{inputValue}</output>
        <input
          type="range"
          id={configKey}
          value={configValue}
          min={minValue}
          max={maxValue}
          onChange={handleUpdate}
          step={step}
          className="w-20 rounded border border-slate-600 bg-slate-800 px-2 py-1 text-right font-mono text-white focus:border-blue-400 focus:outline-none"
        />
      </div>
    </label>
  );
}
