"use client";

import { useState, useEffect } from "react";

const TABS = [
  { id: "chat", label: "Chat (stream)" },
  { id: "vision", label: "Vision / OCR" },
  { id: "speech", label: "Speech → Text" },
];

export default function Home() {
  const [tab, setTab] = useState("chat");
  return (
    <div className="wrap">
      <h1>Groq Playground</h1>
      <p className="sub">Chat streaming · vision · speech-to-text. Key stays server-side.</p>
      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "chat" && <ChatPanel />}
      {tab === "vision" && <VisionPanel />}
      {tab === "speech" && <SpeechPanel />}
    </div>
  );
}

function ChatPanel() {
  const [prompt, setPrompt] = useState("Explain the importance of fast language models.");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const [stat, setStat] = useState(null);
  const [models, setModels] = useState([]);
  const [model, setModel] = useState("llama-3.3-70b-versatile");
  const [system, setSystem] = useState("");
  const [temperature, setTemperature] = useState(1);
  const [maxTokens, setMaxTokens] = useState(1024);

  useEffect(() => {
    fetch("/api/models")
      .then((r) => r.json())
      .then((d) => {
        if (d.models?.length) {
          setModels(d.models);
          if (!d.models.includes(model)) setModel(d.models[0]);
        }
      })
      .catch(() => {});
  }, []);

  async function run() {
    setBusy(true);
    setOut("");
    setStat(null);
    const t0 = performance.now();
    let firstTokenMs = null;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, model, system, temperature, maxTokens }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || `HTTP ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      let meta = null;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (firstTokenMs == null) firstTokenMs = performance.now() - t0;
        acc += dec.decode(value, { stream: true });
        // Trailing meta record after the 0x1E separator.
        const sep = acc.indexOf("\x1e");
        if (sep !== -1) {
          try { meta = JSON.parse(acc.slice(sep + 1)); } catch {}
          acc = acc.slice(0, sep);
        }
        setOut(acc);
      }
      const totalMs = performance.now() - t0;
      const usage = meta?.usage;
      // Prefer Groq server-side completion_time; fall back to wall clock.
      const genSec = usage?.completion_time ?? totalMs / 1000;
      const ct = usage?.completion_tokens;
      setStat({
        totalMs: Math.round(totalMs),
        ttft: firstTokenMs != null ? Math.round(firstTokenMs) : null,
        tps: ct && genSec ? Math.round(ct / genSec) : null,
        tokens: ct ?? null,
      });
    } catch (err) {
      setOut(`Error: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="label">Model</div>
      <select className="select" value={model} onChange={(e) => setModel(e.target.value)}>
        {(models.length ? models : [model]).map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>
      <div className="label">System prompt (optional)</div>
      <input
        type="text"
        value={system}
        onChange={(e) => setSystem(e.target.value)}
        placeholder="e.g. You are a terse assistant."
      />
      <div className="row">
        <div className="field">
          <div className="label">Temperature: {Number(temperature).toFixed(2)}</div>
          <input
            type="range" min="0" max="2" step="0.05"
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
          />
        </div>
        <div className="field">
          <div className="label">Max tokens</div>
          <input
            type="number" min="1" max="32768"
            value={maxTokens}
            onChange={(e) => setMaxTokens(e.target.value)}
          />
        </div>
      </div>
      <div className="label">Prompt</div>
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      <button className="go" onClick={run} disabled={busy || !prompt.trim()}>
        {busy ? "Streaming…" : "Send"}
      </button>
      <div className="out">{out || <span style={{ color: "#8a8a94" }}>Response appears here…</span>}</div>
      {stat && (
        <div className="meta">
          {model} · {stat.tps != null && <strong>{stat.tps} tok/s</strong>}
          {stat.ttft != null && <> · TTFT {stat.ttft}ms</>}
          {stat.tokens != null && <> · {stat.tokens} tokens</>}
          {" · "}total {stat.totalMs}ms
        </div>
      )}
    </div>
  );
}

function VisionPanel() {
  const [file, setFile] = useState(null);
  const [question, setQuestion] = useState("Describe this image. Transcribe any text.");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    if (!file) return;
    setBusy(true);
    setOut("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("question", question);
      const res = await fetch("/api/vision", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setOut(data.text);
    } catch (err) {
      setOut(`Error: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="label">Image</div>
      <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
      <div className="label">Question</div>
      <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} />
      <button className="go" onClick={run} disabled={busy || !file}>
        {busy ? "Analyzing…" : "Analyze"}
      </button>
      <div className="out">{out || <span style={{ color: "#8a8a94" }}>Upload image, then Analyze…</span>}</div>
    </div>
  );
}

function SpeechPanel() {
  const [file, setFile] = useState(null);
  const [out, setOut] = useState("");
  const [dur, setDur] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (!file) return;
    setBusy(true);
    setOut("");
    setDur(null);
    try {
      const fd = new FormData();
      fd.append("audio", file);
      const res = await fetch("/api/speech", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setOut(data.text);
      setDur(data.duration);
    } catch (err) {
      setOut(`Error: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="label">Audio file (mp3, wav, m4a, flac…)</div>
      <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files[0])} />
      <button className="go" onClick={run} disabled={busy || !file}>
        {busy ? "Transcribing…" : "Transcribe"}
      </button>
      <div className="out">{out || <span style={{ color: "#8a8a94" }}>Upload audio, then Transcribe…</span>}</div>
      {dur != null && <div className="meta">audio duration: {dur}s</div>}
    </div>
  );
}
