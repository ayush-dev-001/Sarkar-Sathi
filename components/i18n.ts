"use client";
// UI languages: Hindi (Devanagari), English, Telugu.
// The choice is kept in localStorage ("ss_lang") and shared by every page.
import { useCallback, useEffect, useState } from "react";

export type Lang = "hi" | "en" | "te";
export const LANGS: { id: Lang; label: string; short: string; speech: string }[] = [
  { id: "hi", label: "हिंदी", short: "हि", speech: "hi-IN" },
  { id: "en", label: "English", short: "EN", speech: "en-IN" },
  { id: "te", label: "తెలుగు", short: "తె", speech: "te-IN" },
];
const KEY = "ss_lang";
const EVT = "ss-lang";

export function readLang(): Lang {
  try {
    const v = window.localStorage.getItem(KEY);
    if (v === "hi" || v === "en" || v === "te") return v;
    const p = JSON.parse(window.localStorage.getItem("ss_profile") || "null");
    if (p?.lang === "hi" || p?.lang === "en" || p?.lang === "te") return p.lang;
  } catch {
    /* ignore */
  }
  return "hi";
}

export function useLang(): [Lang, (l: Lang) => void, boolean] {
  const [lang, setLangState] = useState<Lang>("hi");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setLangState(readLang());
    setReady(true);
    const on = () => setLangState(readLang());
    window.addEventListener(EVT, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(EVT, on);
      window.removeEventListener("storage", on);
    };
  }, []);
  const setLang = useCallback((l: Lang) => {
    try {
      window.localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
    setLangState(l);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [lang, setLang, ready];
}

/* ------------------------------------------------------------------ */
/* Landing                                                             */
/* ------------------------------------------------------------------ */
// Manifesto items: w = word, g = grey word, lbl = sticker label, tile = pixel tile, spark = sparkle
export type MItem =
  | { k: "w" | "g"; t: string }
  | { k: "lbl"; t: string; bg: string; rot: number; small?: boolean; dot?: boolean }
  | { k: "stack"; a: { t: string; bg: string; rot: number }; b: { t: string; bg: string; rot: number } }
  | { k: "tile"; icon: string; bg: string; rot: number; big?: boolean }
  | { k: "spark"; small?: boolean };

type LandingText = {
  nav: [string, string, string, string, string];
  cta: string;
  heroSub: string;
  process: { l1: [string, string][]; l2: [string, string][]; sub: string; btn: string };
  skyTop: [string, string][];
  skyBottom: [string, string][];
  intro: { r1: [string, string][]; r2: [string, string][]; labels: [string, string, string] };
  items: MItem[];
  final: { h: string; p: string; a: string; b: string; small: string };
};
// [text, "g" for grey | ""]
export const LANDING: Record<Lang, LandingText> = {
  hi: {
    nav: ["होम", "कैसे काम करता है", "योजनाएँ", "फ़ोन कॉल", "क्यों साथी"],
    cta: "साथी से बात करें",
    heroSub: "हर सरकारी योजना, आपकी भाषा में, कदम-दर-कदम।",
    process: {
      l1: [["योजना", "g"], ["से", ""], ["__chip", ""], ["सीधे", "g"], ["आप", ""], ["तक,", ""]],
      l2: [["बिना", ""], ["किसी", "g"], ["दलाल", ""], ["के", ""]],
      sub: "पात्रता, सरकारी फ़ीस, दस्तावेज़ और नज़दीकी CSC, सब एक बातचीत में।",
      btn: "अपनी योजनाएँ देखें",
    },
    skyTop: [["वेबसाइट", "g"], ["चलानी", "g"], ["नहीं आती?", ""]],
    skyBottom: [["कोई", "g"], ["बात", ""], ["नहीं।", "g"], ["बस फ़ोन उठाइए।", ""]],
    intro: { r1: [["हर", "g"], ["योजना,", ""]], r2: [["आपकी", ""], ["भाषा में।", "g"]], labels: ["हिंदी · English · తెలుగు", "फ़ोन या वेबसाइट", "बिना दलाल"] },
    items: [
      { k: "tile", icon: "rupee", bg: "#F2C79A", rot: -12, big: true },
      { k: "g", t: "सरकारी" }, { k: "w", t: "फ़ीस," },
      { k: "stack", a: { t: "₹ इससे ज़्यादा नहीं", bg: "#DDAD95", rot: -8 }, b: { t: "सिर्फ़ सरकारी स्रोत", bg: "#B0AEC6", rot: 6 } },
      { k: "w", t: "पूरी" }, { k: "g", t: "चेकलिस्ट," }, { k: "spark" },
      { k: "tile", icon: "document", bg: "#BAD9E6", rot: 8 },
      { k: "w", t: "नज़दीकी" }, { k: "w", t: "CSC" }, { k: "g", t: "और" }, { k: "g", t: "दलाल" }, { k: "g", t: "की" },
      { k: "w", t: "कोई" }, { k: "w", t: "ज़रूरत" }, { k: "w", t: "नहीं।" },
      { k: "lbl", t: "कदम-दर-कदम", bg: "#EFCEBE", rot: -8 }, { k: "tile", icon: "wheat", bg: "#D5E3C9", rot: 10 }, { k: "spark", small: true },
      { k: "lbl", t: "आपकी भाषा में", bg: "#B0AEC6", rot: 3 },
      { k: "g", t: "मिस्ड" }, { k: "g", t: "कॉल" }, { k: "w", t: "दीजिए," },
      { k: "lbl", t: "फ़्री कॉल", bg: "#BAD9E6", rot: -10 }, { k: "tile", icon: "phone", bg: "#EFCEBE", rot: -8, big: true },
      { k: "w", t: "साथी" }, { k: "w", t: "वापस" }, { k: "w", t: "कॉल" }, { k: "w", t: "करेगा" }, { k: "g", t: "और" }, { k: "g", t: "हर" }, { k: "g", t: "कदम" }, { k: "g", t: "पर" }, { k: "w", t: "साथ" }, { k: "w", t: "चलेगा।" },
    ],
    final: { h: "तो, शुरू करें?", p: "दो मिनट में जानिए कौन-सी योजना आपके लिए है, और आवेदन कैसे करना है।", a: "साथी से बात करें", b: "मुझे कॉल करो", small: "हैकाथॉन प्रोटोटाइप · जानकारी सिर्फ़ सरकारी स्रोतों से · कोई दस्तावेज़ अपलोड नहीं" },
  },
  en: {
    nav: ["Home", "How it works", "Schemes", "Phone call", "Why Saathi"],
    cta: "Talk to Saathi",
    heroSub: "Every government scheme, in your language, step by step.",
    process: {
      l1: [["From", "g"], ["the", ""], ["__chip", ""], ["scheme", "g"], ["straight", ""], ["to you,", ""]],
      l2: [["without", ""], ["any", "g"], ["middleman", ""]],
      sub: "Eligibility, official fee, documents and the nearest CSC, all in one conversation.",
      btn: "See your schemes",
    },
    skyTop: [["Can't", "g"], ["use a", "g"], ["website?", ""]],
    skyBottom: [["No", "g"], ["problem.", ""], ["Just", "g"], ["pick up the phone.", ""]],
    intro: { r1: [["Every", "g"], ["scheme,", ""]], r2: [["in your", ""], ["language.", "g"]], labels: ["हिंदी · English · తెలుగు", "phone or website", "no middlemen"] },
    items: [
      { k: "tile", icon: "rupee", bg: "#F2C79A", rot: -12, big: true },
      { k: "g", t: "Official" }, { k: "w", t: "fee," },
      { k: "stack", a: { t: "₹ not a rupee more", bg: "#DDAD95", rot: -8 }, b: { t: "official sources only", bg: "#B0AEC6", rot: 6 } },
      { k: "w", t: "a full" }, { k: "g", t: "checklist," }, { k: "spark" },
      { k: "tile", icon: "document", bg: "#BAD9E6", rot: 8 },
      { k: "w", t: "the nearest" }, { k: "w", t: "CSC" }, { k: "g", t: "and" }, { k: "g", t: "no" }, { k: "g", t: "need" },
      { k: "w", t: "for" }, { k: "w", t: "a" }, { k: "w", t: "middleman." },
      { k: "lbl", t: "step by step", bg: "#EFCEBE", rot: -8 }, { k: "tile", icon: "wheat", bg: "#D5E3C9", rot: 10 }, { k: "spark", small: true },
      { k: "lbl", t: "in your language", bg: "#B0AEC6", rot: 3 },
      { k: "g", t: "Give" }, { k: "g", t: "a missed" }, { k: "w", t: "call," },
      { k: "lbl", t: "free call", bg: "#BAD9E6", rot: -10 }, { k: "tile", icon: "phone", bg: "#EFCEBE", rot: -8, big: true },
      { k: "w", t: "Saathi" }, { k: "w", t: "calls" }, { k: "w", t: "you back" }, { k: "g", t: "and" }, { k: "g", t: "walks" }, { k: "g", t: "with you," }, { k: "w", t: "every" }, { k: "w", t: "step." },
    ],
    final: { h: "Shall we start?", p: "Find out in two minutes which scheme is for you, and how to apply.", a: "Talk to Saathi", b: "Call me", small: "Hackathon prototype · Facts from official sources only · No document uploads" },
  },
  te: {
    nav: ["హోమ్", "ఎలా పనిచేస్తుంది", "పథకాలు", "ఫోన్ కాల్", "సాథీ ఎందుకు"],
    cta: "సాథీతో మాట్లాడండి",
    heroSub: "ప్రతి ప్రభుత్వ పథకం, మీ భాషలో, అడుగడుగునా.",
    process: {
      l1: [["పథకం", "g"], ["నుండి", ""], ["__chip", ""], ["నేరుగా", "g"], ["మీ", ""], ["వరకు,", ""]],
      l2: [["ఏ", ""], ["మధ్యవర్తి", "g"], ["లేకుండా", ""]],
      sub: "అర్హత, అధికారిక ఫీజు, పత్రాలు మరియు దగ్గరి CSC, అన్నీ ఒకే సంభాషణలో.",
      btn: "మీ పథకాలు చూడండి",
    },
    skyTop: [["వెబ్‌సైట్", "g"], ["వాడటం", "g"], ["రాదా?", ""]],
    skyBottom: [["పర్వాలేదు.", "g"], ["ఫోన్", ""], ["ఎత్తండి,", "g"], ["చాలు.", ""]],
    intro: { r1: [["ప్రతి", "g"], ["పథకం,", ""]], r2: [["మీ", ""], ["భాషలో.", "g"]], labels: ["हिंदी · English · తెలుగు", "ఫోన్ లేదా వెబ్‌సైట్", "మధ్యవర్తులు లేరు"] },
    items: [
      { k: "tile", icon: "rupee", bg: "#F2C79A", rot: -12, big: true },
      { k: "g", t: "అధికారిక" }, { k: "w", t: "ఫీజు," },
      { k: "stack", a: { t: "₹ ఇంతకంటే ఎక్కువ కాదు", bg: "#DDAD95", rot: -8 }, b: { t: "అధికారిక వనరులు మాత్రమే", bg: "#B0AEC6", rot: 6 } },
      { k: "w", t: "పూర్తి" }, { k: "g", t: "చెక్‌లిస్ట్," }, { k: "spark" },
      { k: "tile", icon: "document", bg: "#BAD9E6", rot: 8 },
      { k: "w", t: "దగ్గరి" }, { k: "w", t: "CSC" }, { k: "g", t: "మరియు" }, { k: "g", t: "మధ్యవర్తి" }, { k: "g", t: "అవసరం" },
      { k: "w", t: "అస్సలు" }, { k: "w", t: "లేదు." },
      { k: "lbl", t: "అడుగడుగునా", bg: "#EFCEBE", rot: -8 }, { k: "tile", icon: "wheat", bg: "#D5E3C9", rot: 10 }, { k: "spark", small: true },
      { k: "lbl", t: "మీ భాషలో", bg: "#B0AEC6", rot: 3 },
      { k: "g", t: "మిస్డ్" }, { k: "g", t: "కాల్" }, { k: "w", t: "ఇవ్వండి," },
      { k: "lbl", t: "ఉచిత కాల్", bg: "#BAD9E6", rot: -10 }, { k: "tile", icon: "phone", bg: "#EFCEBE", rot: -8, big: true },
      { k: "w", t: "సాథీ" }, { k: "w", t: "తిరిగి" }, { k: "w", t: "కాల్" }, { k: "w", t: "చేసి" }, { k: "g", t: "ప్రతి" }, { k: "g", t: "అడుగులో" }, { k: "w", t: "మీతో" }, { k: "w", t: "ఉంటుంది." },
    ],
    final: { h: "మొదలుపెడదామా?", p: "ఏ పథకం మీకోసమో, ఎలా దరఖాస్తు చేయాలో రెండు నిమిషాల్లో తెలుసుకోండి.", a: "సాథీతో మాట్లాడండి", b: "నాకు కాల్ చేయండి", small: "హ్యాకథాన్ ప్రోటోటైప్ · అధికారిక వనరుల నుండి మాత్రమే సమాచారం · పత్రాలు అప్‌లోడ్ అవసరం లేదు" },
  },
};

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */
export const LOGIN: Record<Lang, Record<string, string>> = {
  hi: {
    hello: "नमस्ते!", helloSub: "मैं आपका", brand: "सरकारी साथी।",
    privacy: "आपकी जानकारी सिर्फ़ इस ब्राउज़र में रहती है। हम कोई दस्तावेज़, आधार या बैंक की जानकारी नहीं माँगेंगे।",
    title: "शुरू करते हैं", sub: "बस तीन चीज़ें, फिर साथी आपसे बात करेगा।",
    name: "आपका नाम", namePh: "जैसे: रमेश कुमार", phone: "फ़ोन नंबर (कॉल के लिए, ज़रूरी नहीं)", state: "आपका राज्य",
    go: "आगे बढ़ें", note: "डेमो लॉगिन: कोई OTP या पासवर्ड नहीं।", errName: "अपना नाम लिखिए", errPhone: "फ़ोन नंबर 10 अंकों का होना चाहिए",
  },
  en: {
    hello: "Namaste!", helloSub: "I am your", brand: "Sarkari Saathi.",
    privacy: "Your details stay in this browser only. We never ask for documents, Aadhaar or bank details.",
    title: "Let's get started", sub: "Just three things, then Saathi will talk with you.",
    name: "Your name", namePh: "e.g. Ramesh Kumar", phone: "Phone number (for the call, optional)", state: "Your state",
    go: "Continue", note: "Demo login: no OTP or password.", errName: "Please enter your name", errPhone: "Phone number must be 10 digits",
  },
  te: {
    hello: "నమస్కారం!", helloSub: "నేను మీ", brand: "సర్కారీ సాథీ.",
    privacy: "మీ వివరాలు ఈ బ్రౌజర్‌లో మాత్రమే ఉంటాయి. మేము పత్రాలు, ఆధార్ లేదా బ్యాంక్ వివరాలు ఎప్పుడూ అడగము.",
    title: "మొదలుపెడదాం", sub: "కేవలం మూడు విషయాలు, తర్వాత సాథీ మీతో మాట్లాడుతుంది.",
    name: "మీ పేరు", namePh: "ఉదా: రమేష్ కుమార్", phone: "ఫోన్ నంబర్ (కాల్ కోసం, ఐచ్ఛికం)", state: "మీ రాష్ట్రం",
    go: "ముందుకు", note: "డెమో లాగిన్: OTP లేదా పాస్‌వర్డ్ లేదు.", errName: "మీ పేరు రాయండి", errPhone: "ఫోన్ నంబర్ 10 అంకెలు ఉండాలి",
  },
};

/* ------------------------------------------------------------------ */
/* Saathi                                                              */
/* ------------------------------------------------------------------ */
export const SAATHI: Record<Lang, Record<string, string>> = {
  hi: {
    hello: "नमस्ते{n}! मैं आपका सरकारी साथी हूँ। पासपोर्ट, आयुष्मान कार्ड या पीएम-किसान, किस काम में मदद चाहिए? माइक बटन दबाकर बोलिए, या लिखिए।",
    tapToTalk: "बात करने के लिए दबाइए", connecting: "जोड़ा जा रहा है…", listening: "सुन रहा हूँ…", speaking: "साथी बोल रहा है…", ended: "बातचीत खत्म",
    mute: "म्यूट", unmute: "माइक चालू", end: "खत्म करें", placeholder: "संदेश लिखिए…", send: "भेजें",
    chips: "मुझे पासपोर्ट बनवाना है|मेरी योजनाएँ दिखाओ|क्या मैं पीएम-किसान के लिए योग्य हूँ?",
    call: "मुझे कॉल करो", callOk: "कॉल आ रहा है! फ़ोन उठाइए।", callSoon: "कॉल अभी सेट नहीं है।", noPhone: "कॉल के लिए पहले लॉगिन में फ़ोन नंबर डालिए।",
    you: "आप", saathi: "साथी", profile: "आपकी जानकारी", change: "बदलें", micDenied: "माइक की अनुमति नहीं मिली। ब्राउज़र में माइक allow कीजिए, या लिखकर पूछिए.",
    voiceFail: "आवाज़ वाली बातचीत शुरू नहीं हो पाई", typing: "साथी लिख रहा है…", chatFail: "जवाब नहीं आ पाया",
  },
  en: {
    hello: "Namaste{n}! I am your Sarkari Saathi. Passport, Ayushman card or PM-Kisan, what do you need help with? Tap the mic button and speak, or type.",
    tapToTalk: "Tap to talk", connecting: "Connecting…", listening: "Listening…", speaking: "Saathi is speaking…", ended: "Conversation ended",
    mute: "Mute", unmute: "Unmute", end: "End", placeholder: "Type a message…", send: "Send",
    chips: "I want to get a passport|Show my schemes|Am I eligible for PM-Kisan?",
    call: "Call me", callOk: "Calling you now! Pick up your phone.", callSoon: "Calling is not set up yet.", noPhone: "Add your phone number at login to get a call.",
    you: "You", saathi: "Saathi", profile: "Your details", change: "Change", micDenied: "Microphone permission was denied. Allow the mic in your browser, or type instead.",
    voiceFail: "Couldn't start the voice conversation", typing: "Saathi is typing…", chatFail: "Couldn't get a reply",
  },
  te: {
    hello: "నమస్కారం{n}! నేను మీ సర్కారీ సాథీని. పాస్‌పోర్ట్, ఆయుష్మాన్ కార్డ్ లేదా పీఎం-కిసాన్, దేనిలో సహాయం కావాలి? మైక్ బటన్ నొక్కి మాట్లాడండి, లేదా రాయండి.",
    tapToTalk: "మాట్లాడటానికి నొక్కండి", connecting: "కనెక్ట్ అవుతోంది…", listening: "వింటున్నాను…", speaking: "సాథీ మాట్లాడుతోంది…", ended: "సంభాషణ ముగిసింది",
    mute: "మ్యూట్", unmute: "మైక్ ఆన్", end: "ముగించండి", placeholder: "సందేశం రాయండి…", send: "పంపండి",
    chips: "నాకు పాస్‌పోర్ట్ కావాలి|నా పథకాలు చూపించు|నేను పీఎం-కిసాన్‌కు అర్హుడినా?",
    call: "నాకు కాల్ చేయండి", callOk: "కాల్ వస్తోంది! ఫోన్ ఎత్తండి.", callSoon: "కాల్ ఇంకా సెట్ కాలేదు.", noPhone: "కాల్ కోసం ముందుగా లాగిన్‌లో ఫోన్ నంబర్ ఇవ్వండి.",
    you: "మీరు", saathi: "సాథీ", profile: "మీ వివరాలు", change: "మార్చండి", micDenied: "మైక్ అనుమతి లభించలేదు. బ్రౌజర్‌లో మైక్ allow చేయండి, లేదా రాసి అడగండి.",
    voiceFail: "వాయిస్ సంభాషణ ప్రారంభం కాలేదు", typing: "సాథీ రాస్తోంది…", chatFail: "సమాధానం రాలేదు",
  },
};

export const LANG_NAME_FOR_AGENT: Record<Lang, string> = { hi: "Hindi (Devanagari or Hinglish is fine)", en: "English", te: "Telugu (Telugu script)" };
