// Language provider: English / हिंदी / বাংলা. Missing hi/bn keys fall back to English.
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { storage } from "./utils/storage";

export type Lang = "en" | "hi" | "bn";
export const LANG_LABELS: Record<Lang, string> = { en: "EN", hi: "हिं", bn: "বাং" };

const en = {
  tagline: "Safar Aapka, Pahunch Humari",
  get_started: "Get Started",
  login: "Login",
  register: "Register",
  or: "or",
  choose_language: "Choose language",
  become_driver: "Become a Toto Driver",
  safe: "Safe",
  eco: "Eco-friendly",
  trusted: "Trusted",
  hello: "Namaskar",
  where_to: "Where to?",
  pickup: "Pickup",
  destination: "Destination",
  current_location: "Current location",
  choose_mode: "Choose your ride",
  schedule_later: "Schedule for later",
  book_now: "Book now",
  nearby_places: "Nearby places",
  pick_your_ride: "Pick your ride",
  coming_soon: "Coming soon",
  selected: "Selected",
  private: "Private",
  shared: "Shared",
  confirm_vehicle: "Confirm vehicle",
  choose_fare: "Fare Overview",
  estimated_fare: "Estimated fare",
  pickup_in: "Pickup in",
  distance: "Distance",
  finding_driver: "Finding a Toto driver near you…",
  driver_on_way: "Driver is on the way",
  driver_arrived: "Your driver has arrived",
  share_otp: "Share this OTP with your driver",
  ride_started: "Ride started",
  arriving_in: "Arriving in",
  min: "min",
  call: "Call",
  whatsapp: "WhatsApp",
  cancel_ride: "Cancel ride",
  ride_details: "Ride details",
  ride_completed: "Ride completed",
  final_fare: "Final fare",
  payment_status: "Payment status",
  rate_driver: "How was your ride?",
  submit: "Submit",
  done: "Done",
  home: "Home",
  services: "Services",
  recent_ride: "Recent Ride",
  account: "Account",
  current: "Current",
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
  rentals: "Rentals",
  offers: "Offers",
  refer_earn: "Refer & Earn",
  help: "Help & Support",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  logout: "Logout",
  profile: "Profile",
  edit_profile: "Edit profile",
  save: "Save",
  phone_number: "Mobile number",
  send_otp: "Send OTP",
  enter_otp: "Enter OTP",
  verify: "Verify",
  resend_in: "Resend OTP in",
  resend: "Resend OTP",
  full_name: "Full name",
  email_optional: "Email (optional)",
  referral_optional: "Referral code (optional)",
  continue: "Continue",
  not_serviceable: "Pahuncho isn't available here yet",
  retry: "Try again",
  no_rides: "No rides here yet",
  search_place: "Search a place",
  enable_location: "Enable location",
  location_why: "Find nearby pickup points and set your pickup automatically.",
  open_settings: "Open Settings",
  date: "Date",
  time: "Time",
  now: "Now",
  later: "Later",
  coupon: "Coupon code",
  apply: "Apply",
  pay_cash: "Pay the driver in cash",
};

type Key = keyof typeof en;

const hi: Partial<Record<Key, string>> = {
  get_started: "शुरू करें", login: "लॉगिन करें", register: "रजिस्टर करें", or: "या", choose_language: "भाषा चुनें",
  become_driver: "टोटो ड्राइवर बनें", safe: "सुरक्षित", eco: "इको-फ्रेंडली", trusted: "भरोसेमंद", hello: "नमस्ते",
  where_to: "कहाँ जाना है?", pickup: "पिकअप", destination: "गंतव्य", current_location: "वर्तमान स्थान",
  choose_mode: "अपनी सवारी चुनें", schedule_later: "बाद के लिए शेड्यूल करें", book_now: "अभी बुक करें",
  nearby_places: "आस-पास की जगहें", pick_your_ride: "अपनी सवारी चुनें", coming_soon: "जल्द आ रहा है", selected: "चुना गया",
  private: "प्राइवेट", shared: "शेयर्ड", confirm_vehicle: "वाहन पक्का करें", choose_fare: "किराया विवरण",
  estimated_fare: "अनुमानित किराया", pickup_in: "पिकअप", distance: "दूरी",
  finding_driver: "आपके पास टोटो ड्राइवर ढूँढ रहे हैं…", driver_on_way: "ड्राइवर आ रहा है", driver_arrived: "ड्राइवर पहुँच गया है",
  share_otp: "यह OTP ड्राइवर को बताएं", ride_started: "सवारी शुरू", arriving_in: "पहुँचने में", min: "मि", call: "कॉल",
  cancel_ride: "सवारी रद्द करें", ride_details: "सवारी विवरण", ride_completed: "सवारी पूरी हुई", final_fare: "अंतिम किराया",
  rate_driver: "आपकी सवारी कैसी रही?", submit: "जमा करें", done: "हो गया", home: "होम", services: "सेवाएं",
  recent_ride: "हाल की सवारी", account: "खाता", rentals: "किराये पर", offers: "ऑफ़र", refer_earn: "रेफर करें",
  help: "सहायता", logout: "लॉगआउट", phone_number: "मोबाइल नंबर", send_otp: "OTP भेजें", enter_otp: "OTP दर्ज करें",
  verify: "सत्यापित करें", full_name: "पूरा नाम", continue: "आगे बढ़ें", not_serviceable: "पहुँचो यहाँ अभी उपलब्ध नहीं है",
  search_place: "जगह खोजें", now: "अभी", later: "बाद में", pay_cash: "ड्राइवर को नकद भुगतान करें",
};

const bn: Partial<Record<Key, string>> = {
  get_started: "শুরু করুন", login: "লগইন করুন", register: "রেজিস্টার করুন", or: "বা", choose_language: "ভাষা বাছুন",
  become_driver: "টোটো ড্রাইভার হন", safe: "নিরাপদ", eco: "পরিবেশবান্ধব", trusted: "বিশ্বস্ত", hello: "নমস্কার",
  where_to: "কোথায় যাবেন?", pickup: "পিকআপ", destination: "গন্তব্য", current_location: "বর্তমান অবস্থান",
  choose_mode: "আপনার রাইড বাছুন", schedule_later: "পরে যাওয়ার জন্য বুক করুন", book_now: "এখনই বুক করুন",
  nearby_places: "কাছাকাছি জায়গা", pick_your_ride: "আপনার রাইড বাছুন", coming_soon: "শীঘ্রই আসছে", selected: "বাছাই করা",
  private: "প্রাইভেট", shared: "শেয়ার্ড", confirm_vehicle: "গাড়ি নিশ্চিত করুন", choose_fare: "ভাড়ার বিবরণ",
  estimated_fare: "আনুমানিক ভাড়া", pickup_in: "পিকআপ", distance: "দূরত্ব",
  finding_driver: "কাছাকাছি টোটো ড্রাইভার খোঁজা হচ্ছে…", driver_on_way: "ড্রাইভার আসছেন", driver_arrived: "ড্রাইভার পৌঁছে গেছেন",
  share_otp: "এই OTP ড্রাইভারকে বলুন", ride_started: "রাইড শুরু", arriving_in: "পৌঁছাতে", min: "মি", call: "কল",
  cancel_ride: "রাইড বাতিল", ride_details: "রাইডের বিবরণ", ride_completed: "রাইড সম্পূর্ণ", final_fare: "চূড়ান্ত ভাড়া",
  rate_driver: "রাইড কেমন ছিল?", submit: "জমা দিন", done: "হয়ে গেছে", home: "হোম", services: "পরিষেবা",
  recent_ride: "সাম্প্রতিক রাইড", account: "অ্যাকাউন্ট", rentals: "ভাড়া", offers: "অফার", refer_earn: "রেফার করুন",
  help: "সাহায্য", logout: "লগআউট", phone_number: "মোবাইল নম্বর", send_otp: "OTP পাঠান", enter_otp: "OTP লিখুন",
  verify: "যাচাই করুন", full_name: "পুরো নাম", continue: "এগিয়ে যান", not_serviceable: "পহুঁচো এখানে এখনও নেই",
  search_place: "জায়গা খুঁজুন", now: "এখন", later: "পরে", pay_cash: "ড্রাইভারকে নগদে দিন",
};

const dicts: Record<Lang, Partial<Record<Key, string>>> = { en, hi, bn };

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string };
const LangCtx = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => en[k] });
const KEY = "pahuncho.lang";

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    storage.getItem<string>(KEY, "en").then((l) => l && setLangState(l as Lang));
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    storage.setItem(KEY, l);
  }, []);
  const t = useCallback((k: Key) => dicts[lang][k] ?? en[k], [lang]);
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
