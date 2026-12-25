import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { LANG_LABELS, type LangCode } from '../i18n';

interface Props {
  lang: LangCode;
  onLangChange: (l: LangCode) => void;
  onTryLive: () => void;
}

interface ReelScene {
  title: string;
  subtitle: string;
  badge: string;
  stat: string;
}

const REEL_SCRIPTS: Record<LangCode, { speechLang: string; scenes: [ReelScene, ReelScene, ReelScene] }> = {
  en: {
    speechLang: 'en-IN',
    scenes: [
      { title: '1. Tap Rapido / Uber Shift Preset', subtitle: 'Log 16 rides, Cash ₹650 + Wallet ₹520 & Petrol ₹155 in 5 seconds — even offline.', badge: 'Scene 1 • 0:00–0:10', stat: 'Gross: ₹1,170' },
      { title: '2. See True Net Profit After Fuel & EMI', subtitle: 'Auto-deducts platform commission, petrol, repair & daily EMI share.', badge: 'Scene 2 • 0:10–0:20', stat: 'Net: ₹725 (₹11.3/km)' },
      { title: '3. Share Profit Card & Service Alerts', subtitle: 'Send daily or weekly report on WhatsApp & get engine oil alerts before breakdown.', badge: 'Scene 3 • 0:20–0:30', stat: '₹99/mo • ₹3.30/day' },
    ],
  },
  hi: {
    speechLang: 'hi-IN',
    scenes: [
      { title: '1. एक टैप में Rapido / Uber शिफ्ट लॉग करें', subtitle: '16 राइड, नकद ₹650 + वॉलेट ₹520 और पेट्रोल ₹155 ऑफलाइन भी सेव करें।', badge: 'सीन 1 • 0:00–0:10', stat: 'कुल कमाई: ₹1,170' },
      { title: '2. पेट्रोल और EMI के बाद असली मुनाफा देखें', subtitle: 'कमीशन, पेट्रोल, मरम्मत और रोज़ाना EMI अपने आप घटती है।', badge: 'सीन 2 • 0:10–0:20', stat: 'शुद्ध मुनाफा: ₹725' },
      { title: '3. WhatsApp रिपोर्ट और सर्विस अलर्ट पाएं', subtitle: 'साप्ताहिक हिसाब शेयर करें और इंजन ऑयल रिमाइंडर पाएं।', badge: 'सीन 3 • 0:20–0:30', stat: '₹99/माह • ₹3.30/दिन' },
    ],
  },
  ta: {
    speechLang: 'ta-IN',
    scenes: [
      { title: '1. ஒரு தட்டில் Rapido / Uber ஷிப்ட் பதிவு', subtitle: '16 சவாரிகள், ரொக்கம் ₹650 + வாலட் ₹520, பெட்ரோல் ₹155 ஆஃப்லைனிலும் சேமிக்கலாம்.', badge: 'காட்சி 1 • 0:00–0:10', stat: 'மொத்த வருமானம்: ₹1,170' },
      { title: '2. பெட்ரோல் & EMI கழித்த நிகர லாபம்', subtitle: 'கமிஷன், எரிபொருள், பழுதுபார்ப்பு மற்றும் தினசரி EMI தானாகக் கழிக்கப்படும்.', badge: 'காட்சி 2 • 0:10–0:20', stat: 'நிகர லாபம்: ₹725' },
      { title: '3. WhatsApp பகிர்வு & சர்வீஸ் எச்சரிக்கை', subtitle: 'வார அல்லது மாத லாப அறிக்கை மற்றும் என்ஜின் ஆயில் நினைவூட்டல் பெறுங்கள்.', badge: 'காட்சி 3 • 0:20–0:30', stat: '₹99/மாதம் • ₹3.30/நாள்' },
    ],
  },
  te: {
    speechLang: 'te-IN',
    scenes: [
      { title: '1. ఒక ట్యాప్‌లో Rapido / Uber షిఫ్ట్ లాగ్', subtitle: '16 రైడ్‌లు, నగదు ₹650 + వాలెట్ ₹520, పెట్రోల్ ₹155 ఆఫ్‌లైన్‌లోనూ సేవ్ చేయండి.', badge: 'సీన్ 1 • 0:00–0:10', stat: 'మొత్తం: ₹1,170' },
      { title: '2. పెట్రోల్ & EMI తర్వాత నికర లాభం', subtitle: 'కమీషన్, పెట్రోల్, రిపేర్ మరియు రోజువారీ EMI ఆటోమేటిక్‌గా తీసివేయబడతాయి.', badge: 'సీన్ 2 • 0:10–0:20', stat: 'నికర లాభం: ₹725' },
      { title: '3. WhatsApp రిపోర్ట్ & సర్వీస్ అలర్ట్', subtitle: 'వారపు లాభం షేర్ చేయండి మరియు ఇంజిన్ ఆయిల్ అలర్ట్‌లు పొందండి.', badge: 'సీన్ 3 • 0:20–0:30', stat: '₹99/నెల • ₹3.30/రోజు' },
    ],
  },
  kn: {
    speechLang: 'kn-IN',
    scenes: [
      { title: '1. ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ Rapido / Uber ಶಿಫ್ಟ್ ಲಾಗ್', subtitle: '16 ರೈಡ್‌ಗಳು, ನಗದು ₹650 + ವಾಲೆಟ್ ₹520, ಪೆಟ್ರೋಲ್ ₹155 ಆಫ್‌ಲೈನ್‌ನಲ್ಲೂ ಉಳಿಸಿ.', badge: 'ದೃಶ್ಯ 1 • 0:00–0:10', stat: 'ಒಟ್ಟು: ₹1,170' },
      { title: '2. ಪೆಟ್ರೋಲ್ ಮತ್ತು EMI ನಂತರ ನಿವ್ವಳ ಲಾಭ', subtitle: 'ಕಮಿಷನ್, ಪೆಟ್ರೋಲ್, ದುರಸ್ತಿ ಮತ್ತು ದೈನಂದಿನ EMI ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಳೆಯುತ್ತದೆ.', badge: 'ದೃಶ್ಯ 2 • 0:10–0:20', stat: 'ನಿವ್ವಳ ಲಾಭ: ₹725' },
      { title: '3. WhatsApp ವರದಿ ಮತ್ತು ಸರ್ವಿಸ್ ಅಲರ್ಟ್', subtitle: 'ವಾರದ ಲಾಭ ಹಂಚಿಕೊಳ್ಳಿ ಮತ್ತು ಎಂಜಿನ್ ಆಯಿಲ್ ಅಲರ್ಟ್ ಪಡೆಯಿರಿ.', badge: 'ದೃಶ್ಯ 3 • 0:20–0:30', stat: '₹99/ತಿಂಗಳು • ₹3.30/ದಿನ' },
    ],
  },
  ml: {
    speechLang: 'ml-IN',
    scenes: [
      { title: '1. ഒറ്റ ടാപ്പിൽ Rapido / Uber ഷിഫ്റ്റ് ലോഗ്', subtitle: '16 റൈഡുകൾ, പണം ₹650 + വാലറ്റ് ₹520, പെട്രോൾ ₹155 ഓഫ്‌ലൈനിലും സേവ് ചെയ്യാം.', badge: 'രംഗം 1 • 0:00–0:10', stat: 'ആകെ: ₹1,170' },
      { title: '2. പെട്രോളും EMI-യും കഴിച്ച് യഥാർത്ഥ ലാഭം', subtitle: 'കമ്മീഷൻ, ഇന്ധനം, അറ്റകുറ്റപ്പണി, പ്രതിദിന EMI എന്നിവ തനിയെ കുറയും.', badge: 'രംഗം 2 • 0:10–0:20', stat: 'ലാഭം: ₹725' },
      { title: '3. WhatsApp റിപ്പോർട്ടും സർവീസ് അലർട്ടും', subtitle: 'ആഴ്ചതോറുമുള്ള ലാഭം ഷെയർ ചെയ്യുകയും എൻജിൻ ഓയിൽ അലർട്ട് നേടുകയും ചെയ്യുക.', badge: 'രംഗം 3 • 0:20–0:30', stat: '₹99/മാസം • ₹3.30/ദിവസം' },
    ],
  },
  mr: {
    speechLang: 'mr-IN',
    scenes: [
      { title: '1. एका टॅपमध्ये Rapido / Uber शिफ्ट नोंदवा', subtitle: '16 राईड्स, रोख ₹650 + वॉलेट ₹520 आणि पेट्रोल ₹155 ऑफलाइनही सेव्ह करा.', badge: 'दृश्य 1 • 0:00–0:10', stat: 'एकूण कमाई: ₹1,170' },
      { title: '2. पेट्रोल व EMI नंतरचा खरा नफा पहा', subtitle: 'कमिशन, इंधन, दुरुस्ती आणि रोजचा EMI हप्ता आपोआप वजा होतो.', badge: 'दृश्य 2 • 0:10–0:20', stat: 'निव्वळ नफा: ₹725' },
      { title: '3. WhatsApp रिपोर्ट व सर्व्हिस अलर्ट मिळवा', subtitle: 'आठवड्याचा हिशोब शेअर करा आणि ऑइल चेंज अलर्ट मिळवा.', badge: 'दृश्य 3 • 0:20–0:30', stat: '₹99/महिना • ₹3.30/दिवस' },
    ],
  },
  gu: {
    speechLang: 'gu-IN',
    scenes: [
      { title: '1. એક ટૅપમાં Rapido / Uber શિફ્ટ લૉગ કરો', subtitle: '16 રાઇડ્સ, રોકડ ₹650 + વોલેટ ₹520 અને પેટ્રોલ ₹155 ઑફલાઇન પણ સેવ કરો.', badge: 'દ્રશ્ય 1 • 0:00–0:10', stat: 'કુલ આવક: ₹1,170' },
      { title: '2. પેટ્રોલ અને EMI પછીનો ચોખ્ખો નફો જુઓ', subtitle: 'કમિશન, ઇંધણ, રિપેર અને દૈનિક EMI આપમેળે બાદ થાય છે.', badge: 'દ્રશ્ય 2 • 0:10–0:20', stat: 'ચોખ્ખો નફો: ₹725' },
      { title: '3. WhatsApp રિપોર્ટ અને સર્વિસ એલર્ટ', subtitle: 'સાપ્તાહિક નફો શેર કરો અને એન્જિન ઓઇલ એલર્ટ મેળવો.', badge: 'દ્રશ્ય 3 • 0:20–0:30', stat: '₹99/મહિનો • ₹3.30/દિવસ' },
    ],
  },
  bn: {
    speechLang: 'bn-IN',
    scenes: [
      { title: '1. এক ট্যাপে Rapido / Uber শিফট লগ করুন', subtitle: '16 রাইড, নগদ ₹650 + ওয়ালেট ₹520 এবং পেট্রোল ₹155 অফলাইনেও সেভ করুন।', badge: 'দৃশ্য 1 • 0:00–0:10', stat: 'মোট আয়: ₹1,170' },
      { title: '2. পেট্রোল ও EMI বাদে আসল লাভ দেখুন', subtitle: 'কমিশন, জ্বালানি, মেরামত ও দৈনিক EMI স্বয়ংক্রিয়ভাবে বাদ যায়।', badge: 'দৃশ্য 2 • 0:10–0:20', stat: 'নিট লাভ: ₹725' },
      { title: '3. WhatsApp রিপোর্ট ও সার্ভিস অ্যালার্ট', subtitle: 'সাপ্তাহিক লাভ শেয়ার করুন এবং ইঞ্জিন অয়েল অ্যালার্ট পান।', badge: 'দৃশ্য 3 • 0:20–0:30', stat: '₹99/মাস • ₹3.30/দিন' },
    ],
  },
  pa: {
    speechLang: 'pa-IN',
    scenes: [
      { title: '1. ਇੱਕ ਟੈਪ ਵਿੱਚ Rapido / Uber ਸ਼ਿਫਟ ਲੌਗ ਕਰੋ', subtitle: '16 ਰਾਈਡਾਂ, ਨਕਦ ₹650 + ਵਾਲਿਟ ₹520 ਅਤੇ ਪੈਟਰੋਲ ₹155 ਆਫਲਾਈਨ ਵੀ ਸੇਵ ਕਰੋ।', badge: 'ਸੀਨ 1 • 0:00–0:10', stat: 'ਕੁੱਲ ਕਮਾਈ: ₹1,170' },
      { title: '2. ਤੇਲ ਤੇ EMI ਤੋਂ ਬਾਅਦ ਅਸਲ ਮੁਨਾਫਾ ਦੇਖੋ', subtitle: 'ਕਮਿਸ਼ਨ, ਤੇਲ, ਮੁਰੰਮਤ ਅਤੇ ਰੋਜ਼ਾਨਾ EMI ਆਪਣੇ ਆਪ ਘਟਦੀ ਹੈ।', badge: 'ਸੀਨ 2 • 0:10–0:20', stat: 'ਸ਼ੁੱਧ ਮੁਨਾਫਾ: ₹725' },
      { title: '3. WhatsApp ਰਿਪੋਰਟ ਤੇ ਸਰਵਿਸ ਅਲਰਟ', subtitle: 'ਹਫਤਾਵਾਰੀ ਹਿਸਾਬ ਸਾਂਝਾ ਕਰੋ ਅਤੇ ਇੰਜਣ ਆਇਲ ਅਲਰਟ ਪਾਓ।', badge: 'ਸੀਨ 3 • 0:20–0:30', stat: '₹99/ਮਹੀਨਾ • ₹3.30/ਦਿਨ' },
    ],
  },
  or: {
    speechLang: 'or-IN',
    scenes: [
      { title: '1. ଗୋଟିଏ ଟ୍ୟାପ୍‌ରେ Rapido / Uber ଶିଫ୍ଟ ଲଗ୍', subtitle: '16 ରାଇଡ୍, ନଗଦ ₹650 + ୱାଲେଟ୍ ₹520 ଓ ପେଟ୍ରୋଲ୍ ₹155 ଅଫଲାଇନରେ ମଧ୍ୟ ସେଭ୍ କରନ୍ତୁ।', badge: 'ଦୃଶ୍ୟ 1 • 0:00–0:10', stat: 'ମୋଟ ଆୟ: ₹1,170' },
      { title: '2. ପେଟ୍ରୋଲ୍ ଓ EMI ପରେ ପ୍ରକୃତ ଲାଭ ଦେଖନ୍ତୁ', subtitle: 'କମିଶନ, ଇନ୍ଧନ, ମରାମତି ଓ ଦୈନିକ EMI ସ୍ୱୟଂଚାଳିତ ଭାବେ କଟିଯାଏ।', badge: 'ଦୃଶ୍ୟ 2 • 0:10–0:20', stat: 'ନିଟ୍ ଲାଭ: ₹725' },
      { title: '3. WhatsApp ରିପୋର୍ଟ ଓ ସର୍ଭିସ୍ ଆଲର୍ଟ', subtitle: 'ସାପ୍ତାହିକ ଲାଭ ଶେୟାର କରନ୍ତୁ ଏବଂ ଇଞ୍ଜିନ୍ ଅଏଲ୍ ଆଲର୍ଟ ପାଆନ୍ତୁ।', badge: 'ଦୃଶ୍ୟ 3 • 0:20–0:30', stat: '₹99/ମାସ • ₹3.30/ଦିନ' },
    ],
  },
  ur: {
    speechLang: 'ur-IN',
    scenes: [
      { title: '1. ایک ٹیپ میں Rapido / Uber شفٹ لاگ کریں', subtitle: '16 رائیڈز، نقد ₹650 + والیٹ ₹520 اور پیٹرول ₹155 آف لائن بھی محفوظ کریں۔', badge: 'سین 1 • 0:00–0:10', stat: 'کل آمدنی: ₹1,170' },
      { title: '2. پیٹرول اور EMI کے بعد اصل منافع دیکھیں', subtitle: 'کمیشن، ایندھن، مرمت اور روزانہ EMI خودکار طور پر منہا ہو جاتی ہے۔', badge: 'سین 2 • 0:10–0:20', stat: 'خالص منافع: ₹725' },
      { title: '3. WhatsApp رپورٹ اور سروس الرٹ پائیں', subtitle: 'ہفتہ وار منافع شیئر کریں اور انجن آئل الرٹ حاصل کریں۔', badge: 'سین 3 • 0:20–0:30', stat: '₹99/ماہ • ₹3.30/دن' },
    ],
  },
  as: {
    speechLang: 'as-IN',
    scenes: [
      { title: '1. এটা টেপত Rapido / Uber শ্বিফট লগ কৰক', subtitle: '16 ৰাইড, নগদ ₹650 + ৱালেট ₹520 আৰু পেট্ৰ’ল ₹155 অফলাইনতো ছেভ কৰক।', badge: 'দৃশ্য 1 • 0:00–0:10', stat: 'মুঠ উপাৰ্জন: ₹1,170' },
      { title: '2. পেট্ৰ’ল আৰু EMI ৰ পিছত প্ৰকৃত লাভ চাওক', subtitle: 'কমিছন, ইন্ধন, মেৰামতি আৰু দৈনিক EMI স্বয়ংক্ৰিয়ভাৱে বিয়োগ হয়।', badge: 'দৃশ্য 2 • 0:10–0:20', stat: 'নিট লাভ: ₹725' },
      { title: '3. WhatsApp ৰিপ’ৰ্ট আৰু ছাৰ্ভিচ এলাৰ্ট', subtitle: 'সাপ্তাহিক লাভ শ্বেয়াৰ কৰক আৰু ইঞ্জিন অইল এলাৰ্ট পাওক।', badge: 'দৃশ্য 3 • 0:20–0:30', stat: '₹99/মাহ • ₹3.30/দিন' },
    ],
  },
  ne: {
    speechLang: 'ne-NP',
    scenes: [
      { title: '1. एक ट्यापमा Rapido / Uber शिफ्ट लग गर्नुहोस्', subtitle: '16 राइड, नगद ₹650 + वालेट ₹520 र पेट्रोल ₹155 अफलाइनमा पनि सेभ गर्नुहोस्।', badge: 'दृश्य 1 • 0:00–0:10', stat: 'कुल आम्दानी: ₹1,170' },
      { title: '2. पेट्रोल र EMI पछि वास्तविक नाफा हेर्नुहोस्', subtitle: 'कमिसन, इन्धन, मर्मत र दैनिक EMI स्वतः घट्छ।', badge: 'दृश्य 2 • 0:10–0:20', stat: 'खुद नाफा: ₹725' },
      { title: '3. WhatsApp रिपोर्ट र सर्भिस अलर्ट पाउनुहोस्', subtitle: 'साप्ताहिक नाफा शेयर गर्नुहोस् र इन्जिन आयल अलर्ट पाउनुहोस्।', badge: 'दृश्य 3 • 0:20–0:30', stat: '₹99/महिना • ₹3.30/दिन' },
    ],
  },
};

export function DemoReelPlayer({ lang, onLangChange, onTryLive }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const lastSpokenKeyRef = useRef<string>('');

  const sceneIdx = elapsedSec < 10 ? 0 : elapsedSec < 20 ? 1 : 2;
  const script = REEL_SCRIPTS[lang] || REEL_SCRIPTS.en;
  const currentScene = script.scenes[sceneIdx];

  const stopAllSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
  }, []);

  const speakScene = useCallback(
    (targetLang: LangCode, idx: number) => {
      const targetScript = REEL_SCRIPTS[targetLang] || REEL_SCRIPTS.en;
      const sc = targetScript.scenes[idx];
      const text = `${sc.title}. ${sc.subtitle}`;
      stopAllSpeech();

      // Check if browser has a native OS voice for this exact language
      const base = targetLang.toLowerCase();
      const voices = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
      const nativeVoice = voices.find((v) => v.lang.toLowerCase().startsWith(base));

      if (nativeVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.voice = nativeVoice;
        utter.lang = nativeVoice.lang;
        utter.rate = 0.98;
        setVoiceStatus(`OS Voice: ${nativeVoice.name}`);
        window.speechSynthesis.speak(utter);
        return;
      }

      // Cloud TTS MP3 fallback (/api/tts) guarantees Tamil & all 14 regional languages speak cleanly
      const audio = new Audio(`/api/tts?lang=${encodeURIComponent(base)}&text=${encodeURIComponent(text)}`);
      audioRef.current = audio;
      setVoiceStatus(`Cloud TTS: ${LANG_LABELS[targetLang]}`);
      audio.play().catch(() => {
        setVoiceStatus(`Tap Play/Voice to hear ${LANG_LABELS[targetLang]}`);
      });
    },
    [stopAllSpeech]
  );

  // Auto-advance 30-second video timer
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= 30) return 0;
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing]);

  // Speak when scene or language changes while Voice is ON
  useEffect(() => {
    if (!voiceOn || !playing) return;
    const key = `${lang}:${sceneIdx}`;
    if (lastSpokenKeyRef.current === key) return;
    lastSpokenKeyRef.current = key;
    speakScene(lang, sceneIdx);
  }, [voiceOn, playing, lang, sceneIdx, speakScene]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, [stopAllSpeech]);

  // Draw animated HD video frame on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const localT = (elapsedSec % 10) / 10;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e3a8a');
    bg.addColorStop(1, '#0369a1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, w, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('MY TRANSPORT CRM • LIVE DEMO VIDEO', 18, 26);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(currentScene.badge, w - 165, 26);

    const px = 395;
    const py = 58;
    const pw = 215;
    const ph = 278;
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(px + 10, py + 12, pw - 20, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('Rider Log • Rapido / Uber', px + 20, py + 33);

    if (sceneIdx === 0) {
      const rides = Math.round(16 * Math.min(1, localT * 1.5));
      const cash = Math.round(650 * Math.min(1, localT * 1.5));
      const wallet = Math.round(520 * Math.min(1, localT * 1.5));

      ctx.fillStyle = localT > 0.2 ? '#0284c7' : '#334155';
      ctx.beginPath();
      ctx.roundRect(px + 16, py + 58, pw - 32, 34, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('⚡ 1-Tap: Rapido Shift', px + 34, py + 79);

      if (localT > 0.15 && localT < 0.45) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 105, py + 75, (localT - 0.15) * 90, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px + 16, py + 104, pw - 32, 148, 10);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`Rides Completed: ${rides}`, px + 28, py + 130);
      ctx.fillText(`Cash Collected: ₹${cash}`, px + 28, py + 156);
      ctx.fillText(`App Wallet: ₹${wallet}`, px + 28, py + 182);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`Gross: ₹${cash + wallet}`, px + 28, py + 216);
      ctx.fillStyle = '#4ade80';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('✓ Works Offline Too', px + 28, py + 238);
    } else if (sceneIdx === 1) {
      const rows = [
        { label: 'Gross Earnings', val: '+₹1,170', color: '#38bdf8' },
        { label: 'Commission', val: '-₹140', color: '#fbbf24' },
        { label: 'Petrol (1.5L)', val: '-₹155', color: '#f87171' },
        { label: 'Daily EMI Share', val: '-₹150', color: '#f87171' },
      ];
      rows.forEach((r, i) => {
        if (localT <= i * 0.15) return;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(px + 14, py + 56 + i * 36, pw - 28, 30, 6);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(r.label, px + 22, py + 75 + i * 36);
        ctx.fillStyle = r.color;
        ctx.font = 'bold 12px monospace';
        ctx.fillText(r.val, px + 135, py + 75 + i * 36);
      });

      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 206, pw - 28, 54, 10);
      ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('TRUE NET TAKE-HOME', px + 26, py + 224);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px monospace';
      ctx.fillText('₹725 (₹11.3/km)', px + 26, py + 247);
    } else {
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 58, pw - 28, 112, 10);
      ctx.fill();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('💬 WhatsApp Profit Card', px + 24, py + 80);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '10.5px monospace';
      ctx.fillText('16 Rides • 64 km', px + 24, py + 104);
      ctx.fillText('Gross: ₹1,170', px + 24, py + 124);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('Net Profit: ₹725 ✅', px + 24, py + 148);

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 182, pw - 28, 74, 10);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('🔔 Service Alert', px + 24, py + 205);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText('Engine Oil due in 450 km', px + 24, py + 226);
      ctx.fillText('Plan: ₹99/mo (₹3.30/day)', px + 24, py + 245);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    wrapText(ctx, currentScene.title, 22, 90, 345, 25);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px system-ui, sans-serif';
    wrapText(ctx, currentScene.subtitle, 22, 162, 345, 19);

    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.roundRect(22, 250, 235, 42, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14.5px monospace';
    ctx.fillText(currentScene.stat, 34, 276);

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, h - 6, w, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, h - 6, (w * elapsedSec) / 30, 6);
  }, [elapsedSec, sceneIdx, currentScene]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            id="demo-reel-lang-select"
            aria-label="Select Demo Video Language (14 Indian Languages)"
            className="select"
            value={lang}
            onChange={(e) => {
              const nextLang = e.target.value as LangCode;
              lastSpokenKeyRef.current = `${nextLang}:${sceneIdx}`;
              onLangChange(nextLang);
              if (voiceOn) speakScene(nextLang, sceneIdx);
            }}
            style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
          >
            {(Object.keys(LANG_LABELS) as LangCode[]).map((code) => (
              <option key={code} value={code}>
                {LANG_LABELS[code]}
              </option>
            ))}
          </select>
          {voiceStatus && voiceOn && (
            <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>
              {voiceStatus}
            </span>
          )}
        </div>
        <button
          id="demo-voice-toggle-btn"
          type="button"
          className={`btn btn-sm ${voiceOn ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            if (voiceOn) {
              stopAllSpeech();
              setVoiceOn(false);
              setVoiceStatus('');
            } else {
              setVoiceOn(true);
              lastSpokenKeyRef.current = `${lang}:${sceneIdx}`;
              speakScene(lang, sceneIdx);
            }
          }}
        >
          {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />} {voiceOn ? 'Voice On' : 'Voice Off (Tap to Speak)'}
        </button>
      </div>

      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: '#0f172a' }}>
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          style={{ width: '100%', height: 'auto', display: 'block', cursor: 'pointer' }}
          onClick={() => setPlaying((p) => !p)}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            lastSpokenKeyRef.current = '';
            setElapsedSec(0);
            setPlaying(true);
          }}
        >
          <RotateCcw size={14} /> Restart
        </button>
        <input
          type="range"
          min={0}
          max={30}
          step={0.5}
          value={elapsedSec}
          aria-label="Demo video timeline"
          onChange={(e) => {
            lastSpokenKeyRef.current = '';
            setElapsedSec(Number(e.target.value));
          }}
          style={{ flex: 1, minWidth: 120 }}
        />
        <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          0:{String(Math.floor(elapsedSec)).padStart(2, '0')} / 0:30
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`btn btn-sm ${sceneIdx === idx ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                lastSpokenKeyRef.current = `${lang}:${idx}`;
                setElapsedSec(idx * 10);
                setPlaying(true);
                if (voiceOn) speakScene(lang, idx);
              }}
            >
              Scene {idx + 1}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onTryLive}>
          Try Live App Now →
        </button>
      </div>
    </div>
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, curY);
      line = words[n] + ' ';
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), x, curY);
}
