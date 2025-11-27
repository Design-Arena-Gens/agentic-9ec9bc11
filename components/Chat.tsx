"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, ModelSettings } from "@/lib/connectors";
import { streamChat } from "@/lib/connectors";
import Settings, { loadSettings } from "@/components/Settings";

function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }, [key, value]);
  return [value, setValue] as const;
}

function speak(text: string) {
  if (typeof window === "undefined") return;
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.0; u.pitch = 1.0;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export default function Chat() {
  const [settings, setSettings] = useState<ModelSettings>(loadSettings());
  const [messages, setMessages] = useLocalStorage<ChatMessage[]>("agentic:chat", [
    { role: "system", content: settings.systemPrompt ?? "You are a helpful local AI assistant." }
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [messages.length, streaming]);

  useEffect(() => {
    // Keep system message in sync
    setMessages(ms => {
      const rest = ms.filter(m => m.role !== "system");
      return [{ role: "system", content: settings.systemPrompt ?? "" }, ...rest];
    });
  }, [settings.systemPrompt, setMessages]);

  const handleSend = useCallback(async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || streaming) return;

    const userMsg: ChatMessage = { role: "user", content };
    const draftAssistant: ChatMessage = { role: "assistant", content: "" };
    setMessages(prev => [...prev, userMsg, draftAssistant]);
    setInput("");
    setStreaming(true);

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const history = messages.filter(m => m.role !== "system").length === 0 ? messages : messages;
      let acc = "";
      for await (const chunk of streamChat(settings, [...history, userMsg])) {
        acc += chunk;
        setMessages(prev => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: acc };
          return next;
        });
      }
      if (settings.enableTts) speak(acc);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: `Error: ${(e as Error).message}` }]);
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }, [input, messages, settings, streaming, setMessages]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  const micSupported = useMemo(() => typeof window !== 'undefined' && ("webkitSpeechRecognition" in window), []);

  const handleMic = useCallback(() => {
    if (!micSupported) return;
    // @ts-ignore
    const Rec = window.webkitSpeechRecognition;
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.onresult = (evt: any) => {
      let final = "";
      for (let i = 0; i < evt.results.length; i++) {
        const r = evt.results[i];
        if (r.isFinal) final = r[0].transcript;
      }
      if (final) setInput(final);
    };
    rec.start();
  }, [micSupported]);

  return (
    <div className="container">
      <div className="header">
        <div className="title">Agentic Chat</div>
        <div className="badge">{settings.backend} ? <span className="code">{settings.model}</span></div>
      </div>
      <div className="main">
        <Settings value={settings} onChange={setSettings} />
        <div className="content">
          <div className="messages" ref={scrollRef}>
            {messages.filter(m => m.role !== "system").map((m, i) => (
              <div key={i} className={`message ${m.role}`}>{m.content}</div>
            ))}
          </div>
          <div className="inputBar">
            <input className="input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="Type a message..." />
            <button className="btn secondary" onClick={handleMic} disabled={!micSupported || !settings.enableStt}>???</button>
            {!streaming ? (
              <button className="btn" onClick={() => handleSend()}>Send</button>
            ) : (
              <button className="btn" onClick={stop} style={{background:'var(--danger)'}}>Stop</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
