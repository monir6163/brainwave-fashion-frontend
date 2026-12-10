"use client";
import React, { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Headphones,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
  X,
} from "lucide-react";
import { useAskVoiceRagAssistantMutation } from "@/redux/api/privateQuery";
import getMedia from "@/utils/getMedia";

const VoiceAssistantWidget = () => {
  const pathname = usePathname();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState("bn");
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | listening | thinking | speaking
  const [transcript, setTranscript] = useState("");
  const [replyText, setReplyText] = useState("");
  const [products, setProducts] = useState([]);
  const [textInput, setTextInput] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);

  const recognitionRef = useRef(null);
  const isOpenRef = useRef(false);
  const isMutedRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const langRef = useRef("bn");

  const [askVoiceRag] = useAskVoiceRagAssistantMutation();

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  // Extract current productId if user is on /product/[id]
  const currentProductId = React.useMemo(() => {
    const match = String(pathname || "").match(/^\/product\/([a-f\d]{24})/i);
    return match ? match[1] : "";
  }, [pathname]);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
  };

  const stopRecognition = () => {
    try {
      recognitionRef.current?.stop();
    } catch (_) {}
  };

  const startRecognition = () => {
    if (
      typeof window === "undefined" ||
      !isOpenRef.current ||
      isMutedRef.current ||
      isSpeakingRef.current
    ) {
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setStatus("idle");
      return;
    }

    try {
      stopRecognition();
      const recognition = new SpeechRecognition();
      recognition.lang = langRef.current === "en" ? "en-US" : "bn-BD";
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => {
        setStatus("listening");
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalText += piece;
          } else {
            interim += piece;
          }
        }
        if (interim) setTranscript(interim);
        if (finalText.trim()) {
          setTranscript(finalText.trim());
          handleSendQuery(finalText.trim());
        }
      };

      recognition.onerror = (e) => {
        if (e?.error === "not-allowed" || e?.error === "service-not-allowed") {
          setSpeechSupported(false);
          setStatus("idle");
        }
      };

      recognition.onend = () => {
        if (
          isOpenRef.current &&
          !isMutedRef.current &&
          !isSpeakingRef.current
        ) {
          setTimeout(() => {
            if (
              isOpenRef.current &&
              !isMutedRef.current &&
              !isSpeakingRef.current
            ) {
              try {
                recognition.start();
              } catch (_) {}
            }
          }, 350);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (_) {
      setSpeechSupported(false);
    }
  };

  const speakText = (text, speechLang) => {
    if (typeof window === "undefined" || !window.speechSynthesis || !text) {
      if (isOpenRef.current && !isMutedRef.current) startRecognition();
      return;
    }

    stopSpeech();
    stopRecognition();
    isSpeakingRef.current = true;
    setStatus("speaking");

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang || (langRef.current === "en" ? "en-US" : "bn-BD");
    utterance.rate = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const prefix = utterance.lang.split("-")[0];
    const matchedVoice = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(prefix),
    );
    if (matchedVoice) utterance.voice = matchedVoice;

    utterance.onend = () => {
      isSpeakingRef.current = false;
      if (isOpenRef.current && !isMutedRef.current) {
        setStatus("listening");
        startRecognition();
      } else {
        setStatus("idle");
      }
    };

    utterance.onerror = () => {
      isSpeakingRef.current = false;
      if (isOpenRef.current && !isMutedRef.current) {
        startRecognition();
      } else {
        setStatus("idle");
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleSendQuery = async (queryText) => {
    const clean = String(queryText || "").trim();
    if (!clean) return;

    stopRecognition();
    setStatus("thinking");

    try {
      const res = await askVoiceRag({
        query: clean,
        currentProductId,
        lang: langRef.current,
      }).unwrap();

      if (res?.replyText) {
        setReplyText(res.replyText);
        setProducts(Array.isArray(res.products) ? res.products : []);
        speakText(res.replyText, res.speechLang);
      } else {
        setStatus("listening");
        startRecognition();
      }
    } catch (_) {
      const fallback =
        langRef.current === "en"
          ? "Sorry, I could not reach the shop server right now."
          : "দুঃখিত, এই মুহূর্তে সার্ভারের সাথে সংযোগ হচ্ছে না। একটু পর আবার বলুন।";
      setReplyText(fallback);
      speakText(fallback);
    }
  };

  const handleOpenCall = () => {
    setIsOpen(true);
    setIsMuted(false);
    isOpenRef.current = true;
    isMutedRef.current = false;
    setTranscript("");
    setReplyText("");
    setProducts([]);
    setTimeout(() => startRecognition(), 250);
  };

  const handleEndCall = () => {
    isOpenRef.current = false;
    setIsOpen(false);
    stopSpeech();
    stopRecognition();
    setStatus("idle");
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;
    if (nextMuted) {
      stopRecognition();
      setStatus(isSpeakingRef.current ? "speaking" : "idle");
    } else {
      startRecognition();
    }
  };

  const handleSwitchLang = (nextLang) => {
    setLang(nextLang);
    langRef.current = nextLang;
    if (isOpen && !isMuted && !isSpeakingRef.current) {
      stopRecognition();
      setTimeout(() => startRecognition(), 200);
    }
  };

  useEffect(() => {
    return () => {
      stopSpeech();
      stopRecognition();
    };
  }, []);

  const statusLabel =
    isMuted
      ? lang === "en"
        ? "Microphone muted"
        : "মাইক্রোফোন মিউট করা"
      : status === "listening"
        ? lang === "en"
          ? "Listening — speak now"
          : "শুনছি — এখন কথা বলুন"
        : status === "thinking"
          ? lang === "en"
            ? "Searching shop catalog..."
            : "প্রোডাক্ট খোঁজা হচ্ছে..."
          : status === "speaking"
            ? lang === "en"
              ? "Assistant speaking..."
              : "উত্তর দিচ্ছি..."
            : lang === "en"
              ? "Ready — speak or type below"
              : "প্রস্তুত — কথা বলুন বা লিখুন";

  return (
    <>
      {/* Floating Shop Assistant Call Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpenCall}
          className="fixed bottom-20 md:bottom-6 right-4 z-40 flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-2xl border border-amber-300 bg-[#fef3c7] hover:bg-[#fde68a] text-gray-900 font-semibold text-xs md:text-sm transition-transform hover:scale-105 cursor-pointer"
          aria-label="Open Voice Shop Assistant"
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <Headphones className="w-4 h-4 text-[#b91c1c]" />
          <span>Shop Assistant</span>
        </button>
      )}

      {/* Shop Assistant Voice Widget Card */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[335px] sm:w-[360px] rounded-2xl border-2 border-gray-900 bg-[#fffaf0] shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#fde68a] px-4 py-3 flex items-center justify-between border-b border-amber-300">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gray-900 text-amber-300 flex items-center justify-center border border-gray-800 shadow-sm">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-sm leading-tight">
                  Shop assistant
                </h3>
                <p className="text-[11px] text-gray-700 font-medium">
                  {statusLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex rounded-md overflow-hidden border border-gray-800/30 bg-white/70 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => handleSwitchLang("bn")}
                  className={`px-1.5 py-0.5 cursor-pointer ${
                    lang === "bn"
                      ? "bg-gray-900 text-white"
                      : "text-gray-700 hover:bg-amber-100"
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchLang("en")}
                  className={`px-1.5 py-0.5 cursor-pointer ${
                    lang === "en"
                      ? "bg-gray-900 text-white"
                      : "text-gray-700 hover:bg-amber-100"
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={handleEndCall}
                className="p-1 rounded-md text-gray-700 hover:bg-black/10 cursor-pointer"
                aria-label="Close assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Voice Visualizer & Conversation Area */}
          <div className="p-4 space-y-3 max-h-[340px] overflow-y-auto bg-[#fffaf0]">
            {/* Visual Soundwave Box */}
            <div className="rounded-xl bg-gradient-to-b from-slate-100 to-slate-200 border border-slate-300 p-3 flex items-center justify-center gap-1.5 h-16">
              {[0.4, 0.8, 0.55, 1, 0.65, 0.9, 0.5, 0.75, 0.45].map((h, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full transition-all duration-300 ${
                    status === "listening" && !isMuted
                      ? "bg-[#086972] animate-pulse"
                      : status === "speaking"
                        ? "bg-[#b91c1c] animate-bounce"
                        : status === "thinking"
                          ? "bg-amber-500 animate-pulse"
                          : "bg-slate-400"
                  }`}
                  style={{
                    height:
                      status === "listening" || status === "speaking"
                        ? `${Math.round(h * 38)}px`
                        : "10px",
                    animationDelay: `${i * 90}ms`,
                  }}
                />
              ))}
            </div>

            {/* Transcript & AI Reply */}
            {transcript || replyText ? (
              <div className="space-y-2 text-xs">
                {transcript && (
                  <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-700">
                    <span className="font-semibold text-gray-900">আপনি: </span>
                    {transcript}
                  </div>
                )}
                {replyText && (
                  <div className="bg-teal-50 border border-teal-200 rounded-lg px-3 py-2 text-gray-800 flex items-start gap-2">
                    <Volume2 className="w-4 h-4 text-[#086972] shrink-0 mt-0.5" />
                    <span>{replyText}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-center text-xs text-gray-600 px-2 py-1">
                {lang === "en"
                  ? "Ask about any product, price, colour or delivery."
                  : "যেকোনো প্রোডাক্ট, দাম, কালার বা ডেলিভারি চার্জ সম্পর্কে জিজ্ঞেস করুন।"}
              </p>
            )}

            {/* Retrieved RAG Product Cards */}
            {products.length > 0 && (
              <div className="space-y-1.5">
                {products.map((prod) => (
                  <button
                    key={prod._id}
                    type="button"
                    onClick={() => router.push(`/product/${prod._id}`)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-white border border-gray-200 hover:border-[#086972] text-left transition cursor-pointer"
                  >
                    {prod.media ? (
                      <img
                        src={getMedia(prod.media)}
                        alt={prod.title}
                        className="w-10 h-10 rounded object-cover shrink-0 border"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded bg-gray-100 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-900 truncate">
                        {prod.title}
                      </p>
                      <p className="text-[11px] font-bold text-[#086972]">
                        ৳{prod.finalPrice}
                        {prod.discount > 0 && (
                          <span className="ml-1.5 line-through text-gray-400 font-normal">
                            ৳{prod.price}
                          </span>
                        )}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Controls + Text Fallback */}
          <div className="px-4 pb-3 pt-2 border-t border-amber-200/70 bg-[#fffaf0] space-y-2.5">
            {(!speechSupported || true) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!textInput.trim()) return;
                  setTranscript(textInput.trim());
                  handleSendQuery(textInput.trim());
                  setTextInput("");
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={
                    lang === "en"
                      ? "Or type your question..."
                      : "অথবা এখানে লিখে জিজ্ঞেস করুন..."
                  }
                  className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#086972]"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded-lg bg-[#086972] text-white hover:bg-[#06545b] cursor-pointer"
                  aria-label="Send question"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleToggleMute}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  isMuted
                    ? "bg-amber-100 border-amber-400 text-amber-900"
                    : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {isMuted ? (
                  <>
                    <MicOff className="w-4 h-4" /> Unmute mic
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" /> Mute microphone
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleEndCall}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-semibold transition cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" /> End call
              </button>
            </div>

            <p className="text-center text-[11px] text-gray-500">
              Your voice is not recorded.
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default VoiceAssistantWidget;
