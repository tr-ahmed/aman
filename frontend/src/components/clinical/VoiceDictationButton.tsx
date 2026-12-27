"use client";

import React, { useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceDictationButton({
  lang = "ar-EG",
  onTranscript,
  label = "إملاء صوتي",
}: {
  lang?: "ar-EG" | "en-US";
  onTranscript: (text: string) => void;
  label?: string;
}) {
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const toggle = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setUnsupported(true);
      setTimeout(() => setUnsupported(false), 3000);
      return;
    }

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const first = ev.results?.[0]?.[0]?.transcript;
      if (first) onTranscript(first.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title={unsupported ? "المتصفح لا يدعم الإملاء الصوتي (استخدم Chrome)" : `${label} (${lang})`}
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
        listening
          ? "bg-rose-600 text-white border-rose-600 animate-pulse"
          : unsupported
            ? "bg-amber-50 text-amber-700 border-amber-300"
            : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:text-teal-700"
      }`}
    >
      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
      <span>{listening ? "جاري الاستماع..." : unsupported ? "استخدم Chrome" : label}</span>
    </button>
  );
}
