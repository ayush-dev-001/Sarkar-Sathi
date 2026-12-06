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
    privacy: "आपका नाम और राज्य सुरक्षित रूप से आपके खाते में रहते हैं, सिर्फ़ आप देख सकते हैं। हम कोई दस्तावेज़, आधार या बैंक की जानकारी नहीं माँगेंगे।",
    title: "शुरू करते हैं", sub: "बस तीन चीज़ें, फिर साथी आपसे बात करेगा।",
    name: "आपका नाम", namePh: "जैसे: रमेश कुमार", phone: "फ़ोन नंबर (कॉल के लिए, ज़रूरी नहीं)", state: "आपका राज्य",
    phoneHint: "डेमो: अभी फ़ोन कॉल सिर्फ़ टीम के 3 रजिस्टर्ड नंबरों पर जाती है (ट्रायल अकाउंट)। वेबसाइट पर बोलकर या लिखकर बात सबके लिए चलती है।", go: "आगे बढ़ें", note: "यह जानकारी बाद में कभी भी बदल सकते हैं।", errName: "अपना नाम लिखिए", errPhone: "फ़ोन नंबर 10 अंकों का होना चाहिए",
  },
  en: {
    hello: "Namaste!", helloSub: "I am your", brand: "Sarkari Saathi.",
    privacy: "Your name and state are stored securely in your account and only you can see them. We never ask for documents, Aadhaar or bank details.",
    title: "Let's get started", sub: "Just three things, then Saathi will talk with you.",
    name: "Your name", namePh: "e.g. Ramesh Kumar", phone: "Phone number (for the call, optional)", state: "Your state",
    phoneHint: "Demo: phone calls currently go only to our team's 3 registered numbers (telecom trial account). Voice and text chat on the website work for everyone.", go: "Continue", note: "You can change these details any time.", errName: "Please enter your name", errPhone: "Phone number must be 10 digits",
  },
  te: {
    hello: "నమస్కారం!", helloSub: "నేను మీ", brand: "సర్కారీ సాథీ.",
    privacy: "మీ పేరు, రాష్ట్రం మీ ఖాతాలో సురక్షితంగా ఉంటాయి, మీరు మాత్రమే చూడగలరు. మేము పత్రాలు, ఆధార్ లేదా బ్యాంక్ వివరాలు ఎప్పుడూ అడగము.",
    title: "మొదలుపెడదాం", sub: "కేవలం మూడు విషయాలు, తర్వాత సాథీ మీతో మాట్లాడుతుంది.",
    name: "మీ పేరు", namePh: "ఉదా: రమేష్ కుమార్", phone: "ఫోన్ నంబర్ (కాల్ కోసం, ఐచ్ఛికం)", state: "మీ రాష్ట్రం",
    phoneHint: "డెమో: ప్రస్తుతం ఫోన్ కాల్ మా టీమ్ 3 నమోదిత నంబర్లకు మాత్రమే వెళ్తుంది (ట్రయల్ ఖాతా). వెబ్‌సైట్‌లో మాట్లాడటం, రాయడం అందరికీ పనిచేస్తుంది.", go: "ముందుకు", note: "ఈ వివరాలను ఎప్పుడైనా మార్చవచ్చు.", errName: "మీ పేరు రాయండి", errPhone: "ఫోన్ నంబర్ 10 అంకెలు ఉండాలి",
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
    call: "मुझे कॉल करो", callOk: "कॉल आ रहा है! फ़ोन उठाइए।", callSoon: "कॉल अभी सेट नहीं है।", callTrial: "डेमो में कॉल सिर्फ़ टीम के 3 रजिस्टर्ड नंबरों पर जाती है (ट्रायल अकाउंट)। आप यहीं माइक दबाकर बोल सकते हैं, बिल्कुल वैसा ही अनुभव।", noPhone: "कॉल के लिए पहले लॉगिन में फ़ोन नंबर डालिए।",
    you: "आप", saathi: "साथी", profile: "आपकी जानकारी", change: "बदलें", micDenied: "माइक की अनुमति नहीं मिली। ब्राउज़र में माइक allow कीजिए, या लिखकर पूछिए.",
    voiceFail: "आवाज़ वाली बातचीत शुरू नहीं हो पाई", typing: "साथी लिख रहा है…", busyRetry: "साथी अभी थोड़ा व्यस्त है। कुछ सेकंड बाद दोबारा भेजिए।", retry: "दोबारा भेजें", chatFail: "जवाब नहीं आ पाया",
  },
  en: {
    hello: "Namaste{n}! I am your Sarkari Saathi. Passport, Ayushman card or PM-Kisan, what do you need help with? Tap the mic button and speak, or type.",
    tapToTalk: "Tap to talk", connecting: "Connecting…", listening: "Listening…", speaking: "Saathi is speaking…", ended: "Conversation ended",
    mute: "Mute", unmute: "Unmute", end: "End", placeholder: "Type a message…", send: "Send",
    chips: "I want to get a passport|Show my schemes|Am I eligible for PM-Kisan?",
    call: "Call me", callOk: "Calling you now! Pick up your phone.", callSoon: "Calling is not set up yet.", callTrial: "In this demo, calls go only to our team's 3 registered numbers (telecom trial account). Tap the mic here for the same voice experience.", noPhone: "Add your phone number at login to get a call.",
    you: "You", saathi: "Saathi", profile: "Your details", change: "Change", micDenied: "Microphone permission was denied. Allow the mic in your browser, or type instead.",
    voiceFail: "Couldn't start the voice conversation", typing: "Saathi is typing…", chatFail: "Couldn't get a reply", busyRetry: "Saathi is a little busy right now. Please try again in a few seconds.", retry: "Try again",
  },
  te: {
    hello: "నమస్కారం{n}! నేను మీ సర్కారీ సాథీని. పాస్‌పోర్ట్, ఆయుష్మాన్ కార్డ్ లేదా పీఎం-కిసాన్, దేనిలో సహాయం కావాలి? మైక్ బటన్ నొక్కి మాట్లాడండి, లేదా రాయండి.",
    tapToTalk: "మాట్లాడటానికి నొక్కండి", connecting: "కనెక్ట్ అవుతోంది…", listening: "వింటున్నాను…", speaking: "సాథీ మాట్లాడుతోంది…", ended: "సంభాషణ ముగిసింది",
    mute: "మ్యూట్", unmute: "మైక్ ఆన్", end: "ముగించండి", placeholder: "సందేశం రాయండి…", send: "పంపండి",
    chips: "నాకు పాస్‌పోర్ట్ కావాలి|నా పథకాలు చూపించు|నేను పీఎం-కిసాన్‌కు అర్హుడినా?",
    call: "నాకు కాల్ చేయండి", callOk: "కాల్ వస్తోంది! ఫోన్ ఎత్తండి.", callSoon: "కాల్ ఇంకా సెట్ కాలేదు.", callTrial: "డెమోలో కాల్ మా టీమ్ 3 నమోదిత నంబర్లకు మాత్రమే వెళ్తుంది (ట్రయల్ ఖాతా). అదే అనుభవం కోసం ఇక్కడ మైక్ నొక్కండి.", noPhone: "కాల్ కోసం ముందుగా లాగిన్‌లో ఫోన్ నంబర్ ఇవ్వండి.",
    you: "మీరు", saathi: "సాథీ", profile: "మీ వివరాలు", change: "మార్చండి", micDenied: "మైక్ అనుమతి లభించలేదు. బ్రౌజర్‌లో మైక్ allow చేయండి, లేదా రాసి అడగండి.",
    voiceFail: "వాయిస్ సంభాషణ ప్రారంభం కాలేదు", typing: "సాథీ రాస్తోంది…", busyRetry: "సాథీ ఇప్పుడు కొంచెం బిజీగా ఉంది. కొన్ని సెకన్ల తర్వాత మళ్లీ పంపండి.", retry: "మళ్లీ పంపండి", chatFail: "సమాధానం రాలేదు",
  },
};

export const LANG_NAME_FOR_AGENT: Record<Lang, string> = { hi: "Hindi (Devanagari or Hinglish is fine)", en: "English", te: "Telugu (Telugu script)" };

/* ------------------------------------------------------------------ */
/* Cards (checklist, centres, document check)                          */
/* ------------------------------------------------------------------ */
type CardText = {
  svc: Record<string, string>;
  checklist: string; fee: string; free: string; feeWarn: string; carry: string; where: string; steps: string; neverPay: string;
  helpline: string; print: string; share: string; copied: string; confirm: string; centres: string; unverified: string; tatkaal: string;
  docBtn: string; docChecking: string; docTitle: string; docPrivacy: string; forPassport: string; address: string; dob: string;
  yes: string; no: string; conditional: string; alsoUseful: string; docFail: string;
  docs: Record<string, string>; notes: Record<string, string>;
};
export const CARDS: Record<Lang, CardText> = {
  hi: {
    svc: { passport: "पासपोर्ट", ayushman: "आयुष्मान कार्ड", pm_kisan: "पीएम-किसान" },
    checklist: "आपकी चेकलिस्ट", fee: "सरकारी फ़ीस", free: "मुफ़्त", feeWarn: "इससे ज़्यादा कोई माँगे तो वह सरकारी नहीं है।", carry: "साथ ले जाएँ",
    where: "कहाँ जाना है", steps: "कदम", neverPay: "इनके लिए कभी पैसे न दें", helpline: "हेल्पलाइन", print: "प्रिंट", share: "शेयर", copied: "कॉपी हो गया",
    confirm: "एक बार सरकारी साइट पर पुष्टि करें", centres: "नज़दीकी केंद्र", unverified: "फ़ोन करके पुष्टि करें", tatkaal: "तत्काल",
    docBtn: "दस्तावेज़ जाँचें", docChecking: "Gemini दस्तावेज़ देख रहा है…", docTitle: "दस्तावेज़ जाँच", docPrivacy: "फ़ोटो सेव नहीं हुई। कोई नंबर या नाम नहीं पढ़ा गया।",
    forPassport: "पासपोर्ट के लिए", address: "पते का प्रमाण", dob: "जन्मतिथि का प्रमाण", yes: "हाँ", no: "नहीं", conditional: "शर्तों के साथ",
    alsoUseful: "इनमें भी काम आएगा", docFail: "दस्तावेज़ जाँच नहीं हो पाई",
    docs: { aadhaar: "आधार कार्ड", voter_id: "वोटर आईडी", pan: "पैन कार्ड", birth_certificate: "जन्म प्रमाण पत्र", class10_certificate: "10वीं का प्रमाणपत्र", school_leaving_certificate: "स्कूल छोड़ने का प्रमाणपत्र", driving_licence: "ड्राइविंग लाइसेंस", bank_passbook: "बैंक पासबुक", electricity_bill: "बिजली का बिल", water_bill: "पानी का बिल", gas_connection: "गैस कनेक्शन", rent_agreement: "किराया अनुबंध", ration_card: "राशन कार्ड", land_record: "ज़मीन का रिकॉर्ड (फ़र्द/जमाबंदी)", passport: "पासपोर्ट", other: "दूसरा दस्तावेज़", unclear: "पहचान नहीं हो पाई" },
    notes: { aadhaar_dob: "आधार जन्मतिथि का प्रमाण नहीं माना जाता। साथ में 10वीं का प्रमाणपत्र या जन्म प्रमाण पत्र रखें।", aadhaar_validation: "आधार पते का प्रमाण है (सत्यापन के अधीन)।", voter_exact_dob: "वोटर आईडी पर पूरी जन्मतिथि छपी हो तभी वह जन्मतिथि का प्रमाण है।", born_after_2023: "1 अक्टूबर 2023 या उसके बाद जन्म हो तो सिर्फ़ जन्म प्रमाण पत्र ही मान्य है।", non_ecr: "10वीं पास होना Non-ECR का प्रमाण भी है।", passbook_photo: "सिर्फ़ चालू खाते की फ़ोटो वाली पासबुक चलती है, साधारण स्टेटमेंट नहीं।", bill_advisory: "मौजूदा नियमों के अनुसार हाल का होना चाहिए।", conditions_apply: "शर्तें लागू।", ration_family: "आयुष्मान में परिवार का रिकॉर्ड ढूँढने में मदद करता है।", land_own_name: "पीएम-किसान के लिए ज़मीन आपके अपने नाम पर होनी चाहिए।", old_passport: "पुराना पासपोर्ट री-इश्यू में लगेगा; पति/पत्नी या माता-पिता का पासपोर्ट पते के लिए शर्तों के साथ चलता है।", other_doc: "यह सूची में नहीं है। आधार, 10वीं का प्रमाणपत्र या वोटर आईडी आज़माएँ।", retake: "फ़ोटो साफ़ नहीं है। रोशनी में, पूरा दस्तावेज़ फ़्रेम में रखकर दोबारा लें।", blurry: "फ़ोटो धुंधली है, असली दस्तावेज़ साफ़ होना चाहिए।" },
  },
  en: {
    svc: { passport: "Passport", ayushman: "Ayushman card", pm_kisan: "PM-Kisan" },
    checklist: "Your checklist", fee: "Official fee", free: "Free", feeWarn: "If anyone asks for more, it is not official.", carry: "Carry with you",
    where: "Where to go", steps: "Steps", neverPay: "Never pay for", helpline: "Helpline", print: "Print", share: "Share", copied: "Copied",
    confirm: "Please confirm once on the official site", centres: "Nearest centres", unverified: "call to confirm", tatkaal: "Tatkaal",
    docBtn: "Check a document", docChecking: "Gemini is looking at the document…", docTitle: "Document check", docPrivacy: "Photo not saved. No numbers or names were read.",
    forPassport: "For passport", address: "Address proof", dob: "Date of birth proof", yes: "Yes", no: "No", conditional: "With conditions",
    alsoUseful: "Also useful for", docFail: "Couldn't check the document",
    docs: { aadhaar: "Aadhaar card", voter_id: "Voter ID", pan: "PAN card", birth_certificate: "Birth certificate", class10_certificate: "Class 10 certificate", school_leaving_certificate: "School leaving certificate", driving_licence: "Driving licence", bank_passbook: "Bank passbook", electricity_bill: "Electricity bill", water_bill: "Water bill", gas_connection: "Gas connection", rent_agreement: "Rent agreement", ration_card: "Ration card", land_record: "Land record (Fard/Jamabandi)", passport: "Passport", other: "Other document", unclear: "Couldn't identify" },
    notes: { aadhaar_dob: "Aadhaar is not accepted as date of birth proof. Also carry a Class 10 or birth certificate.", aadhaar_validation: "Aadhaar works as address proof (subject to validation).", voter_exact_dob: "A Voter ID is DOB proof only if the full date of birth is printed.", born_after_2023: "If born on or after 1 Oct 2023, only a birth certificate is accepted.", non_ecr: "Class 10 pass also proves Non-ECR.", passbook_photo: "Only a photo passbook of a running account works, not a plain statement.", bill_advisory: "Must be recent as per current rules.", conditions_apply: "Conditions apply.", ration_family: "Helps find your family record for Ayushman.", land_own_name: "For PM-Kisan the land must be in your own name.", old_passport: "Old passport is needed for re-issue; a spouse's or parent's passport works for address with conditions.", other_doc: "Not in the list. Try Aadhaar, Class 10 certificate or Voter ID.", retake: "Photo not clear. Retake in good light with the whole document in frame.", blurry: "Photo is blurry; the real document must be clear." },
  },
  te: {
    svc: { passport: "పాస్‌పోర్ట్", ayushman: "ఆయుష్మాన్ కార్డ్", pm_kisan: "పీఎం-కిసాన్" },
    checklist: "మీ చెక్‌లిస్ట్", fee: "అధికారిక ఫీజు", free: "ఉచితం", feeWarn: "ఎవరైనా ఇంతకంటే ఎక్కువ అడిగితే అది అధికారికం కాదు.", carry: "తీసుకెళ్లండి",
    where: "ఎక్కడికి వెళ్లాలి", steps: "దశలు", neverPay: "వీటికి ఎప్పుడూ డబ్బు ఇవ్వకండి", helpline: "హెల్ప్‌లైన్", print: "ప్రింట్", share: "షేర్", copied: "కాపీ అయింది",
    confirm: "ఒకసారి అధికారిక సైట్‌లో నిర్ధారించుకోండి", centres: "దగ్గరి కేంద్రాలు", unverified: "ఫోన్ చేసి నిర్ధారించుకోండి", tatkaal: "తత్కాల్",
    docBtn: "పత్రాన్ని తనిఖీ చేయండి", docChecking: "Gemini పత్రాన్ని చూస్తోంది…", docTitle: "పత్ర తనిఖీ", docPrivacy: "ఫోటో సేవ్ కాలేదు. ఏ నంబర్లు లేదా పేర్లు చదవలేదు.",
    forPassport: "పాస్‌పోర్ట్ కోసం", address: "చిరునామా రుజువు", dob: "పుట్టిన తేదీ రుజువు", yes: "అవును", no: "కాదు", conditional: "షరతులతో",
    alsoUseful: "వీటికి కూడా ఉపయోగపడుతుంది", docFail: "పత్రాన్ని తనిఖీ చేయలేకపోయాం",
    docs: { aadhaar: "ఆధార్ కార్డ్", voter_id: "ఓటర్ ఐడీ", pan: "పాన్ కార్డ్", birth_certificate: "జనన ధృవీకరణ పత్రం", class10_certificate: "10వ తరగతి సర్టిఫికెట్", school_leaving_certificate: "స్కూల్ లీవింగ్ సర్టిఫికెట్", driving_licence: "డ్రైవింగ్ లైసెన్స్", bank_passbook: "బ్యాంక్ పాస్‌బుక్", electricity_bill: "కరెంట్ బిల్లు", water_bill: "నీటి బిల్లు", gas_connection: "గ్యాస్ కనెక్షన్", rent_agreement: "అద్దె ఒప్పందం", ration_card: "రేషన్ కార్డ్", land_record: "భూమి రికార్డు", passport: "పాస్‌పోర్ట్", other: "ఇతర పత్రం", unclear: "గుర్తించలేకపోయాం" },
    notes: { aadhaar_dob: "ఆధార్‌ను పుట్టిన తేదీ రుజువుగా అంగీకరించరు. 10వ తరగతి లేదా జనన ధృవీకరణ పత్రం కూడా తీసుకెళ్లండి.", aadhaar_validation: "ఆధార్ చిరునామా రుజువుగా పనిచేస్తుంది (ధృవీకరణకు లోబడి).", voter_exact_dob: "పూర్తి పుట్టిన తేదీ ముద్రించి ఉంటేనే ఓటర్ ఐడీ పుట్టిన తేదీ రుజువు.", born_after_2023: "1 అక్టోబర్ 2023 లేదా తర్వాత పుట్టినవారికి జనన ధృవీకరణ పత్రం మాత్రమే.", non_ecr: "10వ తరగతి పాస్ Non-ECR రుజువు కూడా.", passbook_photo: "నడుస్తున్న ఖాతా ఫోటో పాస్‌బుక్ మాత్రమే, సాధారణ స్టేట్‌మెంట్ కాదు.", bill_advisory: "ప్రస్తుత నియమాల ప్రకారం ఇటీవలిది అయి ఉండాలి.", conditions_apply: "షరతులు వర్తిస్తాయి.", ration_family: "ఆయుష్మాన్‌లో మీ కుటుంబ రికార్డు కనుగొనడానికి సహాయపడుతుంది.", land_own_name: "పీఎం-కిసాన్ కోసం భూమి మీ పేరు మీదే ఉండాలి.", old_passport: "రీ-ఇష్యూకు పాత పాస్‌పోర్ట్ కావాలి; భర్త/భార్య లేదా తల్లిదండ్రుల పాస్‌పోర్ట్ షరతులతో చిరునామాకు పనిచేస్తుంది.", other_doc: "ఇది జాబితాలో లేదు. ఆధార్, 10వ తరగతి సర్టిఫికెట్ లేదా ఓటర్ ఐడీ ప్రయత్నించండి.", retake: "ఫోటో స్పష్టంగా లేదు. మంచి వెలుతురులో పూర్తి పత్రం కనిపించేలా మళ్లీ తీయండి.", blurry: "ఫోటో మసకగా ఉంది; అసలు పత్రం స్పష్టంగా ఉండాలి." },
  },
};

/* ------------------------------------------------------------------ */
/* Email OTP login                                                     */
/* ------------------------------------------------------------------ */
export const AUTH: Record<Lang, Record<string, string>> = {
  hi: {
    emailTitle: "लॉगिन करें", emailSub: "अपना ईमेल डालिए। हम 6 अंकों का कोड भेजेंगे, कोई पासवर्ड नहीं।",
    email: "ईमेल", emailPh: "आपका@ईमेल.com", send: "कोड भेजें",
    codeTitle: "कोड डालिए", codeSub: "{e} पर भेजा गया 6 अंकों का कोड लिखिए। स्पैम फ़ोल्डर भी देखिए।", code: "कोड",
    verify: "पुष्टि करें", resendIn: "{s} सेकंड में दोबारा भेज सकते हैं", resend: "कोड दोबारा भेजें", changeEmail: "ईमेल बदलें",
    profileTitle: "आपकी जानकारी", logout: "लॉगआउट", signedIn: "लॉगिन: {e}", wait: "रुकिए…",
    errEmail: "सही ईमेल पता लिखिए", errCode: "6 अंकों का कोड लिखिए", errWrong: "कोड गलत है या उसका समय खत्म हो गया।",
    errTooMany: "बहुत बार कोशिश हो गई। कुछ मिनट बाद फिर कोशिश कीजिए।", errSend: "ईमेल नहीं भेज पाए। थोड़ी देर बाद कोशिश कीजिए।",
    errConfig: "लॉगिन अभी सेट नहीं है।", errNet: "इंटरनेट की समस्या। फिर से कोशिश कीजिए।", errSave: "जानकारी सेव नहीं हो पाई।",
  },
  en: {
    emailTitle: "Log in", emailSub: "Enter your email. We'll send a 6-digit code, no password needed.",
    email: "Email", emailPh: "you@example.com", send: "Send code",
    codeTitle: "Enter the code", codeSub: "Type the 6-digit code sent to {e}. Check your spam folder too.", code: "Code",
    verify: "Verify", resendIn: "You can resend in {s}s", resend: "Resend code", changeEmail: "Change email",
    profileTitle: "Your details", logout: "Log out", signedIn: "Signed in as {e}", wait: "Please wait…",
    errEmail: "Enter a valid email address", errCode: "Enter the 6-digit code", errWrong: "The code is wrong or has expired.",
    errTooMany: "Too many attempts. Please try again in a few minutes.", errSend: "Couldn't send the email. Please try again shortly.",
    errConfig: "Login is not set up yet.", errNet: "Network problem. Please try again.", errSave: "Couldn't save your details.",
  },
  te: {
    emailTitle: "లాగిన్ అవ్వండి", emailSub: "మీ ఈమెయిల్ ఇవ్వండి. 6 అంకెల కోడ్ పంపుతాము, పాస్‌వర్డ్ అవసరం లేదు.",
    email: "ఈమెయిల్", emailPh: "you@example.com", send: "కోడ్ పంపండి",
    codeTitle: "కోడ్ ఇవ్వండి", codeSub: "{e} కి పంపిన 6 అంకెల కోడ్ రాయండి. స్పామ్ ఫోల్డర్ కూడా చూడండి.", code: "కోడ్",
    verify: "నిర్ధారించండి", resendIn: "{s} సెకన్లలో మళ్ళీ పంపవచ్చు", resend: "కోడ్ మళ్ళీ పంపండి", changeEmail: "ఈమెయిల్ మార్చండి",
    profileTitle: "మీ వివరాలు", logout: "లాగౌట్", signedIn: "లాగిన్: {e}", wait: "దయచేసి ఆగండి…",
    errEmail: "సరైన ఈమెయిల్ చిరునామా రాయండి", errCode: "6 అంకెల కోడ్ రాయండి", errWrong: "కోడ్ తప్పు లేదా గడువు ముగిసింది.",
    errTooMany: "చాలా ప్రయత్నాలు జరిగాయి. కొన్ని నిమిషాల తర్వాత ప్రయత్నించండి.", errSend: "ఈమెయిల్ పంపలేకపోయాము. కాసేపట్లో ప్రయత్నించండి.",
    errConfig: "లాగిన్ ఇంకా సెట్ కాలేదు.", errNet: "నెట్‌వర్క్ సమస్య. మళ్ళీ ప్రయత్నించండి.", errSave: "వివరాలు సేవ్ కాలేదు.",
  },
};
