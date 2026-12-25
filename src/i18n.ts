export type LangCode = 'en' | 'hi' | 'mr' | 'gu' | 'ta';

export const LANG_LABELS: Record<LangCode, string> = {
  en: 'English',
  hi: 'हिन्दी (HI)',
  mr: 'मराठी (MR)',
  gu: 'ગુજરાતી (GU)',
  ta: 'தமிழ் (TA)',
};

export interface UiStrings {
  navDashboard: string;
  navFleet: string;
  navTrips: string;
  navFinance: string;
  navBike: string;
  navAutomation: string;
  navDriver: string;
  navSettings: string;
  askCopilot: string;
  heroTitle: string;
  heroStartTrial: string;
  openDemo: string;
  featuresTitle: string;
  plansTitle: string;
  weeklyReport: string;
  monthlyReport: string;
  saveDailyLog: string;
  tyresServiceTitle: string;
}

export const TRANSLATIONS: Record<LangCode, UiStrings> = {
  en: {
    navDashboard: 'Dashboard',
    navFleet: 'Fleet & Drivers',
    navTrips: 'Dispatch & LR',
    navFinance: 'Finance & GST',
    navBike: 'Personal Bike',
    navAutomation: 'GPS, FASTag & WA',
    navDriver: 'Driver Mode',
    navSettings: 'SaaS & Setup',
    askCopilot: 'Ask AI Copilot',
    heroTitle: 'Stop Paying Per-Truck Tax. Run 50 Trucks for ₹3,499/mo.',
    heroStartTrial: 'Start 14-Day Free Trial',
    openDemo: 'Open All-Feature Demo',
    featuresTitle: 'Everything transport owners & dispatchers need',
    plansTitle: 'Stop Paying Per-Truck Tax — Simple Flat Pricing',
    weeklyReport: 'Weekly Report',
    monthlyReport: 'Monthly Report',
    saveDailyLog: 'Save Daily Log',
    tyresServiceTitle: 'Tyres & Workshop Maintenance Log',
  },
  hi: {
    navDashboard: 'डैशबोर्ड',
    navFleet: 'फ्लीट और ड्राइवर',
    navTrips: 'डिस्पैच और LR',
    navFinance: 'हिसाब और GST',
    navBike: 'पर्सनल बाइक',
    navAutomation: 'GPS, FASTag और WA',
    navDriver: 'ड्राइवर मोड',
    navSettings: 'SaaS और सेटअप',
    askCopilot: 'AI कोपायलट पूछें',
    heroTitle: 'प्रति-ट्रक टैक्स बंद करें। ₹3,499/माह में 50 ट्रक चलाएं।',
    heroStartTrial: '14-दिन का फ्री ट्रायल शुरू करें',
    openDemo: 'पूरा डेमो देखें',
    featuresTitle: 'ट्रांसपोर्ट मालिकों और मुंशी के लिए सब कुछ',
    plansTitle: 'आसान फ्लैट प्राइसिंग — ₹99 से ₹11,999/माह',
    weeklyReport: 'साप्ताहिक रिपोर्ट',
    monthlyReport: 'मासिक रिपोर्ट',
    saveDailyLog: 'दैनिक लॉग सेव करें',
    tyresServiceTitle: 'टायर और वर्कशॉप मेंटेनेंस लॉग',
  },
  mr: {
    navDashboard: 'डॅशबोर्ड',
    navFleet: 'फ्लीट आणि ड्रायव्हर',
    navTrips: 'डिस्पॅच आणि LR',
    navFinance: 'हिशोब आणि GST',
    navBike: 'पर्सनल बाईक',
    navAutomation: 'GPS, FASTag आणि WA',
    navDriver: 'ड्रायव्हर मोड',
    navSettings: 'SaaS आणि सेटअप',
    askCopilot: 'AI कोपायलट विचारा',
    heroTitle: 'प्रत्येक ट्रकमागे कर बंद करा. ₹3,499/महिना मध्ये 50 ट्रक चालवा.',
    heroStartTrial: '14 दिवसांची मोफत चाचणी',
    openDemo: 'संपूर्ण डेमो पहा',
    featuresTitle: 'ट्रान्सपोर्ट मालक आणि डिस्पॅचरसाठी सर्व काही',
    plansTitle: 'सोपी फ्लॅट किंमत — ₹99 ते ₹11,999/महिना',
    weeklyReport: 'साप्ताहिक अहवाल',
    monthlyReport: 'मासिक अहवाल',
    saveDailyLog: 'दैनिक नोंद जतन करा',
    tyresServiceTitle: 'टायर आणि वर्कशॉप देखभाल नोंद',
  },
  gu: {
    navDashboard: 'ડેશબોર્ડ',
    navFleet: 'ફ્લીટ અને ડ્રાઈવર',
    navTrips: 'ડિસ્પેચ અને LR',
    navFinance: 'હિસાબ અને GST',
    navBike: 'પર્સનલ બાઇક',
    navAutomation: 'GPS, FASTag અને WA',
    navDriver: 'ડ્રાઈવર મોડ',
    navSettings: 'SaaS અને સેટઅપ',
    askCopilot: 'AI કોપાઇલટ પૂછો',
    heroTitle: 'ટ્રક દીઠ ટેક્સ બંધ કરો. ₹3,499/મહિનામાં 50 ટ્રક ચલાવો.',
    heroStartTrial: '14-દિવસની ફ્રી ટ્રાયલ',
    openDemo: 'સંપૂર્ણ ડેમો જુઓ',
    featuresTitle: 'ટ્રાન્સપોર્ટ માલિકો અને ડિસ્પેચર માટે બધું જ',
    plansTitle: 'સરળ ફ્લેટ કિંમત — ₹99 થી ₹11,999/મહિનો',
    weeklyReport: 'સાપ્તાહિક રિપોર્ટ',
    monthlyReport: 'માસિક રિપોર્ટ',
    saveDailyLog: 'દૈનિક લોગ સેવ કરો',
    tyresServiceTitle: 'ટાયર અને વર્કશોપ મેન્ટેનન્સ લોગ',
  },
  ta: {
    navDashboard: 'டாஷ்போர்டு',
    navFleet: 'வாகனங்கள் & ஓட்டுநர்',
    navTrips: 'டிஸ்பாட்ச் & LR',
    navFinance: 'கணக்கு & GST',
    navBike: 'பர்சனல் பைக்',
    navAutomation: 'GPS, FASTag & WA',
    navDriver: 'டிரைவர் மோட்',
    navSettings: 'SaaS & அமைப்பு',
    askCopilot: 'AI உதவியாளர்',
    heroTitle: 'ஒவ்வொரு லாரிக்கும் கட்டணம் வேண்டாம். ₹3,499/மாதத்தில் 50 லாரிகள்.',
    heroStartTrial: '14-நாள் இலவச சோதனை',
    openDemo: 'முழு டெமோ பார்க்க',
    featuresTitle: 'போக்குவரத்து உரிமையாளர்களுக்கு தேவையான அனைத்தும்',
    plansTitle: 'எளிய கட்டணம் — ₹99 முதல் ₹11,999/மாதம்',
    weeklyReport: 'வாராந்திர அறிக்கை',
    monthlyReport: 'மாதாந்திர அறிக்கை',
    saveDailyLog: 'தினசரி பதிவு சேமி',
    tyresServiceTitle: 'டயர் & சர்வீஸ் பராமரிப்பு பதிவு',
  },
};
