"use client";

import { useEffect, useMemo, useState } from "react";
import type { ModelSettings } from "@/lib/connectors";

export type SettingsProps = {
  value: ModelSettings;
  onChange: (next: ModelSettings) => void;
};

const DEFAULTS: ModelSettings = {
  backend: "ollama",
  baseUrl: "http://localhost:11434",
  model: "llama3.1:latest",
  temperature: 0.7,
  top_p: 0.9,
  max_tokens: 1024,
  seed: 42,
  enableTts: true,
  enableStt: false,
  systemPrompt: "You are a helpful local AI assistant."
};

export function loadSettings(): ModelSettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem("agentic:settings");
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) } as ModelSettings;
  } catch {
    return DEFAULTS;
  }
}

export default function Settings({ value, onChange }: SettingsProps) {
  const [s, setS] = useState<ModelSettings>(value ?? loadSettings());

  useEffect(() => {
    onChange(s);
    try { localStorage.setItem("agentic:settings", JSON.stringify(s)); } catch {}
  }, [s, onChange]);

  const voices = useMemo(() => {
    if (typeof window === "undefined") return [] as SpeechSynthesisVoice[];
    return window.speechSynthesis.getVoices();
  }, []);

  useEffect(() => {
    const id = setTimeout(() => window.speechSynthesis.getVoices(), 300);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="sidebar">
      <div className="setting">
        <h3 style={{margin:0}}>Settings</h3>
        <p className="small">Configure backend, model, and behavior</p>
      </div>

      <div className="setting">
        <h4>Backend</h4>
        <select value={s.backend} onChange={e => setS({ ...s, backend: e.target.value as any })}>
          <option value="ollama">Ollama (http://localhost:11434)</option>
          <option value="lmstudio">LM Studio (http://localhost:1234)</option>
        </select>
      </div>

      <div className="setting">
        <h4>Base URL</h4>
        <input value={s.baseUrl || ""} onChange={e => setS({ ...s, baseUrl: e.target.value })} placeholder="http://localhost:11434" />
        <p className="small">Local endpoint for selected backend</p>
      </div>

      {s.backend === "lmstudio" && (
        <div className="setting">
          <h4>API Key (optional)</h4>
          <input value={s.apiKey || ""} onChange={e => setS({ ...s, apiKey: e.target.value })} placeholder="Bearer token if configured" />
        </div>
      )}

      <div className="setting">
        <h4>Model</h4>
        <input value={s.model} onChange={e => setS({ ...s, model: e.target.value })} placeholder="e.g., llama3.1:latest or any" />
      </div>

      <div className="setting kv">
        <div>
          <h4>Temperature</h4>
          <input type="number" step="0.1" value={s.temperature ?? 0.7} onChange={e => setS({ ...s, temperature: parseFloat(e.target.value) })} />
        </div>
        <div>
          <h4>Top P</h4>
          <input type="number" step="0.05" value={s.top_p ?? 0.9} onChange={e => setS({ ...s, top_p: parseFloat(e.target.value) })} />
        </div>
        <div>
          <h4>Max Tokens</h4>
          <input type="number" value={s.max_tokens ?? 1024} onChange={e => setS({ ...s, max_tokens: parseInt(e.target.value) })} />
        </div>
        <div>
          <h4>Seed</h4>
          <input type="number" value={s.seed ?? 42} onChange={e => setS({ ...s, seed: parseInt(e.target.value) })} />
        </div>
      </div>

      <div className="setting">
        <h4>System Prompt</h4>
        <textarea rows={5} value={s.systemPrompt || ""} onChange={e => setS({ ...s, systemPrompt: e.target.value })} />
      </div>

      <div className="setting">
        <div className="switch">
          <input type="checkbox" checked={!!s.enableTts} onChange={e => setS({ ...s, enableTts: e.target.checked })} id="tts"/>
          <label htmlFor="tts">Enable TTS (voice responses)</label>
        </div>
        <div className="switch">
          <input type="checkbox" checked={!!s.enableStt} onChange={e => setS({ ...s, enableStt: e.target.checked })} id="stt"/>
          <label htmlFor="stt">Enable microphone (experimental)</label>
        </div>
      </div>

      <div className="footer">
        <span className="badge"><span style={{width:8,height:8,background:'#2ecc71',borderRadius:999}}/> Local</span>
        <a className="link" href="https://ollama.com" target="_blank" rel="noreferrer">Docs</a>
      </div>
    </div>
  );
}
