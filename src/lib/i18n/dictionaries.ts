import type { SupportedLanguage } from '@/types/domain';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  nav: {
    home: string;
    findJobs: string;
    findWorkers: string;
    howItWorks: string;
    about: string;
    contact: string;
    help: string;
    setup: string;
    login: string;
    register: string;
    getStarted: string;
    dashboard: string;
    notifications: string;
    savedJobs: string;
    settings: string;
    logout: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    locationPlaceholder: string;
    categoryPlaceholder: string;
    searchBtn: string;
    voiceSearchBtn: string;
    workerCta: string;
    employerCta: string;
  };
  sections: {
    popularCategories: string;
    howItWorks: string;
    workerBenefits: string;
    employerBenefits: string;
    aiMatchingTitle: string;
    liveStatsTitle: string;
    trustTitle: string;
    testimonialsTitle: string;
    testimonialsNotice: string;
    faqTitle: string;
    sampleNotice: string;
  };
  common: {
    dailyWage: string;
    perDay: string;
    applyNow: string;
    saveJob: string;
    saved: string;
    viewDetails: string;
    emergencyBadge: string;
    verifiedEmployer: string;
    unverifiedEmployer: string;
    samplePreviewBadge: string;
    foodProvided: string;
    stayProvided: string;
    workersNeeded: string;
    compatibility: string;
    loading: string;
    submit: string;
    cancel: string;
    report: string;
  };
  chatbot: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    disclaimer: string;
  };
}

export const DICTIONARIES: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    brandName: 'UdyogaMitra',
    tagline: 'Connecting Skills. Creating Opportunities.',
    nav: {
      home: 'Home',
      findJobs: 'Find Jobs',
      findWorkers: 'Find Workers',
      howItWorks: 'How It Works',
      about: 'About Us',
      contact: 'Contact',
      help: 'Help & Support',
      setup: 'Setup Status',
      login: 'Login',
      register: 'Register',
      getStarted: 'Get Started',
      dashboard: 'Dashboard',
      notifications: 'Alerts',
      savedJobs: 'Saved Jobs',
      settings: 'Settings',
      logout: 'Sign Out',
    },
    hero: {
      badge: 'Verified Local Employment Platform • India',
      title: 'Connecting Skills With Opportunities.',
      subtitle:
        'UdyogaMitra connects daily-wage workers with nearby employment opportunities, helping workers find jobs and employers find the right skills.',
      searchPlaceholder: 'Search skill or trade (e.g. Masonry, Electrical)',
      locationPlaceholder: 'City, district, village or PIN code',
      categoryPlaceholder: 'All Job Categories',
      searchBtn: 'Search Jobs',
      voiceSearchBtn: 'Speak to Search',
      workerCta: 'Find Work',
      employerCta: 'Hire Workers',
    },
    sections: {
      popularCategories: 'Explore High-Demand Work Categories',
      howItWorks: 'How UdyogaMitra Works',
      workerBenefits: 'For Workers',
      employerBenefits: 'For Employers',
      aiMatchingTitle: 'Explainable AI Skill Matching',
      liveStatsTitle: 'Platform Statistics',
      trustTitle: 'Built on Trust, Privacy & Fair Wages',
      testimonialsTitle: 'Community Stories',
      testimonialsNotice:
        'Sample stories shown until verified community testimonials are published.',
      faqTitle: 'Frequently Asked Questions',
      sampleNotice:
        'Showing clearly labelled sample preview listings until live Supabase credentials are connected.',
    },
    common: {
      dailyWage: 'Daily Wage',
      perDay: '/ day',
      applyNow: 'Apply Now',
      saveJob: 'Save Job',
      saved: 'Saved',
      viewDetails: 'Apply Now',
      emergencyBadge: 'Urgent / Today',
      verifiedEmployer: 'Verified Employer',
      unverifiedEmployer: 'Verification Pending',
      samplePreviewBadge: 'Sample Preview',
      foodProvided: 'Food Included',
      stayProvided: 'Stay Included',
      workersNeeded: 'Workers Needed',
      compatibility: 'Match',
      loading: 'Loading...',
      submit: 'Submit',
      cancel: 'Cancel',
      report: 'Report',
    },
    chatbot: {
      buttonLabel: 'Ask UdyogaMitra AI',
      title: 'UdyogaMitra Assistant',
      subtitle: 'English • ಕನ್ನಡ • हिन्दी',
      placeholder: 'Ask about nearby jobs, wages, or safety...',
      send: 'Send',
      disclaimer:
        'Grounded exclusively in database records and verified employer statuses.',
    },
  },
  kn: {
    brandName: 'ಉದ್ಯೋಗಮಿತ್ರ',
    tagline: 'ಕೌಶಲ್ಯಗಳನ್ನು ಜೋಡಿಸುತ್ತೇವೆ. ಅವಕಾಶಗಳನ್ನು ಸೃಷ್ಟಿಸುತ್ತೇವೆ.',
    nav: {
      home: 'ಮುಖಪುಟ',
      findJobs: 'ಕೆಲಸ ಹುಡುಕಿ',
      findWorkers: 'ಕಾರ್ಮಿಕರನ್ನು ಹುಡುಕಿ',
      howItWorks: 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      about: 'ನಮ್ಮ ಬಗ್ಗೆ',
      contact: 'ಸಂಪರ್ಕಿಸಿ',
      help: 'ಸಹಾಯ',
      setup: 'ಸೆಟಪ್ ಸ್ಥಿತಿ',
      login: 'ಲಾಗಿನ್',
      register: 'ನೋಂದಣಿ',
      getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      notifications: 'ಸೂಚನೆಗಳು',
      savedJobs: 'ಉಳಿಸಿದ ಕೆಲಸಗಳು',
      settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      logout: 'ಲಾಗ್ ಔಟ್',
    },
    hero: {
      badge: 'ಭಾರತದ ನಂಬಿಕಸ್ತ ಸ್ಥಳೀಯ ಉದ್ಯೋಗ ವೇದಿಕೆ',
      title: 'ಕೌಶಲ್ಯಗಳನ್ನು ಅವಕಾಶಗಳೊಂದಿಗೆ ಜೋಡಿಸಿ.',
      subtitle:
        'ಉದ್ಯೋಗಮಿತ್ರ ದಿನಗೂಲಿ ಕಾರ್ಮಿಕರನ್ನು ಹತ್ತಿರದ ಉದ್ಯೋಗಾವಕಾಶಗಳೊಂದಿಗೆ ಜೋಡಿಸುತ್ತದೆ — ಕಾರ್ಮಿಕರಿಗೆ ಸೂಕ್ತ ಕೆಲಸ ಮತ್ತು ಉದ್ಯೋಗದಾತರಿಗೆ ಸರಿಯಾದ ಕೌಶಲ್ಯ.',
      searchPlaceholder: 'ಕೌಶಲ್ಯ ಅಥವಾ ಕೆಲಸ ಹುಡುಕಿ (ಉದಾ: ಮೇಸ್ತ್ರಿ, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್)',
      locationPlaceholder: 'ಜಿಲ್ಲೆ, ನಗರ, ಗ್ರಾಮ ಅಥವಾ ಪಿನ್ ಕೋಡ್',
      categoryPlaceholder: 'ಎಲ್ಲಾ ವಿಭಾಗಗಳು',
      searchBtn: 'ಕೆಲಸ ಹುಡುಕಿ',
      voiceSearchBtn: 'ಮಾತಿನ ಮೂಲಕ ಹುಡುಕಿ',
      workerCta: 'ಕೆಲಸ ಹುಡುಕಿ',
      employerCta: 'ಕಾರ್ಮಿಕರನ್ನು ನೇಮಿಸಿ',
    },
    sections: {
      popularCategories: 'ಪ್ರಮುಖ ದಿನಗೂಲಿ ಮತ್ತು ಕೌಶಲ್ಯ ವಿಭಾಗಗಳು',
      howItWorks: 'ಉದ್ಯೋಗಮಿತ್ರ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?',
      workerBenefits: 'ಕಾರ್ಮಿಕರಿಗಾಗಿ',
      employerBenefits: 'ಉದ್ಯೋಗದಾತರಿಗಾಗಿ',
      aiMatchingTitle: 'ಪಾರದರ್ಶಕ AI ಕೌಶಲ್ಯ ಹೊಂದಾಣಿಕೆ',
      liveStatsTitle: 'ವೇದಿಕೆಯ ಅಂಕಿಅಂಶಗಳು',
      trustTitle: 'ಭದ್ರತೆ, ಗೌಪ್ಯತೆ ಮತ್ತು ನ್ಯಾಯಯುತ ವೇತನ',
      testimonialsTitle: 'ಸಮುದಾಯದ ಅನುಭವಗಳು',
      testimonialsNotice:
        'ನೈಜ ಬಳಕೆದಾರರ ವಿಮರ್ಶೆಗಳು ಪ್ರಕಟವಾಗುವವರೆಗೆ ಮಾದರಿ ಅನುಭವಗಳನ್ನು ತೋರಿಸಲಾಗಿದೆ.',
      faqTitle: 'ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳು',
      sampleNotice:
        'ಲೈವ್ ಡೇಟಾಬೇಸ್ ಸಂಪರ್ಕಗೊಳ್ಳದ ಕಾರಣ ಮಾದರಿ ಕೆಲಸಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
    },
    common: {
      dailyWage: 'ದಿನಗೂಲಿ',
      perDay: '/ ದಿನ',
      applyNow: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
      saveJob: 'ಉಳಿಸಿ',
      saved: 'ಉಳಿಸಲಾಗಿದೆ',
      viewDetails: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
      emergencyBadge: 'ತುರ್ತು / ಇಂದೇ',
      verifiedEmployer: 'ಪರಿಶೀಲಿಸಿದ ಉದ್ಯೋಗದಾತ',
      unverifiedEmployer: 'ಪರಿಶೀಲನೆ ಬಾಕಿ',
      samplePreviewBadge: 'ಮಾದರಿ ಪೂರ್ವವೀಕ್ಷಣೆ',
      foodProvided: 'ಊಟ ಲಭ್ಯ',
      stayProvided: 'ವಸತಿ ಲಭ್ಯ',
      workersNeeded: 'ಬೇಕಾದ ಕೆಲಸಗಾರರು',
      compatibility: 'ಹೊಂದಾಣಿಕೆ',
      loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
      submit: 'ಸಲ್ಲಿಸಿ',
      cancel: 'ರದ್ದುಮಾಡಿ',
      report: 'ವರದಿ ಮಾಡಿ',
    },
    chatbot: {
      buttonLabel: 'ಉದ್ಯೋಗಮಿತ್ರ AI ಸಹಾಯ',
      title: 'ಉದ್ಯೋಗಮಿತ್ರ ಸಹಾಯಕ',
      subtitle: 'ಕನ್ನಡ • English • हिन्दी',
      placeholder: 'ಹತ್ತಿರದ ಕೆಲಸ, ಸಂಬಳ ಅಥವಾ ಸುರಕ್ಷತೆ ಬಗ್ಗೆ ಕೇಳಿ...',
      send: 'ಕಳುಹಿಸಿ',
      disclaimer: 'ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿರುವ ನಿಜವಾದ ಕೆಲಸಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ.',
    },
  },
  hi: {
    brandName: 'उद्योगमित्र',
    tagline: 'कौशल को जोड़ें। अवसरों का निर्माण करें।',
    nav: {
      home: 'होम',
      findJobs: 'काम खोजें',
      findWorkers: 'श्रमिक खोजें',
      howItWorks: 'कैसे काम करता है',
      about: 'हमारे बारे में',
      contact: 'संपर्क करें',
      help: 'सहायता',
      setup: 'सेटअप स्थिति',
      login: 'लॉग इन',
      register: 'रजिस्टर',
      getStarted: 'शुरू करें',
      dashboard: 'डैशबोर्ड',
      notifications: 'सूचनाएं',
      savedJobs: 'सहेजे गए काम',
      settings: 'सेटिंग्स',
      logout: 'लॉग आउट',
    },
    hero: {
      badge: 'विश्वसनीय स्थानीय रोजगार मंच • भारत',
      title: 'कौशल को अवसरों से जोड़ें।',
      subtitle:
        'उद्योगमित्र दैनिक वेतन श्रमिकों को पास के रोजगार अवसरों से जोड़ता है, जिससे श्रमिकों को काम और नियोक्ताओं को सही कौशल मिल सके।',
      searchPlaceholder: 'कौशल या काम खोजें (जैसे राजमिस्त्री, इलेक्ट्रीशियन)',
      locationPlaceholder: 'ज़िला, शहर, गाँव या पिन कोड',
      categoryPlaceholder: 'सभी श्रेणियाँ',
      searchBtn: 'काम खोजें',
      voiceSearchBtn: 'बोलकर खोजें',
      workerCta: 'काम खोजें',
      employerCta: 'श्रमिक नियुक्त करें',
    },
    sections: {
      popularCategories: 'लोकप्रिय कार्य श्रेणियाँ',
      howItWorks: 'उद्योगमित्र कैसे काम करता है',
      workerBenefits: 'श्रमिकों के लिए',
      employerBenefits: 'नियोक्ताओं के लिए',
      aiMatchingTitle: 'पारदर्शी AI कौशल मिलान',
      liveStatsTitle: 'प्लेटफ़ॉर्म आंकड़े',
      trustTitle: 'विश्वास, गोपनीयता और उचित वेतन',
      testimonialsTitle: 'समुदाय की कहानियाँ',
      testimonialsNotice:
        'सत्यापित उपयोगकर्ता समीक्षाएं आने तक उदाहरण कहानियाँ दिखाई जा रही हैं।',
      faqTitle: 'अक्सर पूछे जाने वाले प्रश्न',
      sampleNotice:
        'लाइव डेटाबेस कनेक्ट होने तक स्पष्ट रूप से चिह्नित सैंपल जॉब्स दिखाए जा रहे हैं।',
    },
    common: {
      dailyWage: 'दैनिक वेतन',
      perDay: '/ दिन',
      applyNow: 'आवेदन करें',
      saveJob: 'सहेजें',
      saved: 'सहेजा गया',
      viewDetails: 'आवेदन करें',
      emergencyBadge: 'तुरंत / आज',
      verifiedEmployer: 'सत्यापित नियोक्ता',
      unverifiedEmployer: 'सत्यापन लंबित',
      samplePreviewBadge: 'सैंपल प्रीव्यू',
      foodProvided: 'भोजन उपलब्ध',
      stayProvided: 'रहने की सुविधा',
      workersNeeded: 'आवश्यक श्रमिक',
      compatibility: 'मिलान',
      loading: 'लोड हो रहा है...',
      submit: 'जमा करें',
      cancel: 'रद्द करें',
      report: 'रिपोर्ट करें',
    },
    chatbot: {
      buttonLabel: 'उद्योगमित्र AI सहायक',
      title: 'उद्योगमित्र सहायक',
      subtitle: 'English • ಕನ್ನಡ • हिन्दी',
      placeholder: 'नज़दीकी काम, वेतन या सुरक्षा के बारे में पूछें...',
      send: 'भेजें',
      disclaimer: 'केवल डेटाबेस में मौजूद वास्तविक नौकरियाँ दिखाता है।',
    },
  },
};

export function getDictionary(lang?: string | null): TranslationDictionary {
  if (lang === 'kn' || lang === 'hi' || lang === 'en') {
    return DICTIONARIES[lang];
  }
  return DICTIONARIES.en;
}
