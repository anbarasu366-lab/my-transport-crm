# My Transport CRM — Google Play Store ASO & Launch Kit

## 1. English (en-IN)
- **App Title (30 chars):** `My Transport CRM: Rider & Fleet`
- **Short Description (80 chars):** `Rapido, Uber, Ola profit, petrol & EMI log + Truck LR, GST, E-Way & GPS CRM.`
- **Keywords:** Rapido driver hisab, Uber Ola profit calculator, bike petrol expense tracker, transport LR book, truck fleet CRM, Tally XML export, E-Way bill app

## 2. Hindi (hi-IN)
- **App Title:** `माय ट्रांसपोर्ट CRM: बाइक व ट्रक`
- **Short Description:** `Rapido, Uber, Ola कमाई, पेट्रोल, EMI हिसाब और ट्रक LR, GST व GPS ऐप।`

## 3. Tamil (ta-IN)
- **App Title:** `மை டிரான்ஸ்போர்ட் CRM: பைக் & லாரி`
- **Short Description:** `Rapido, Uber, Ola நிகர லாபம், பெட்ரோல், EMI & லாரி LR, GST, GPS செயலி.`

## 4. Release Pipeline
- Android `.apk` & Play Store `.aab` are built automatically in `.github/workflows/build.yml` (`./gradlew assembleDebug bundleRelease`).
- Upload the signed `.aab` artifact from GitHub Actions to Google Play Console (Internal Testing -> Production).
