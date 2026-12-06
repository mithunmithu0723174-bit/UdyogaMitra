import type { SupportedLanguage } from '@/types/domain';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  nav: {
    findJobs: string;
    howItWorks: string;
    about: string;
    help: string;
    setup: string;
    login: string;
    register: string;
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
      findJobs: 'Find Jobs',
      howItWorks: 'How It Works',
      about: 'About Us',
      help: 'Help & Support',
      setup: 'Setup Status',
      login: 'Sign In',
      register: 'Join Free',
      dashboard: 'Dashboard',
      notifications: 'Alerts',
      savedJobs: 'Saved Jobs',
      settings: 'Settings',
      logout: 'Sign Out',
    },
    hero: {
      badge: 'AI-Powered Daily-Wage Employment Portal for India',
      title: 'Find Trusted Local Work Near You — Simply & Safely.',
      subtitle:
        'Built for workers, contractors, shops, farms, and factories. Search by voice or PIN code in Kannada, English, and Hindi with transparent daily wages.',
      searchPlaceholder: 'Search skill or job (e.g. Masonry, Painting, Helper)',
      locationPlaceholder: 'District, city, village or PIN code',
      searchBtn: 'Search Jobs',
      voiceSearchBtn: 'Speak to Search',
      workerCta: 'I Want Work (Worker)',
      employerCta: 'I Want to Hire (Employer)',
    },
    sections: {
      popularCategories: 'Popular Daily-Wage & Trade Categories',
      howItWorks: 'How UdyogaMitra Works in 3 Easy Steps',
      workerBenefits: 'Why Workers Trust UdyogaMitra',
      employerBenefits: 'Why Employers & Contractors Hire Here',
      aiMatchingTitle: 'Transparent AI Job Matching — Never a Black Box',
      liveStatsTitle: 'Platform Activity Snapshot',
      testimonialsTitle: 'Community Stories',
      testimonialsNotice:
        'Sample preview stories shown for illustration until verified community submissions are published.',
      faqTitle: 'Frequently Asked Questions',
      sampleNotice:
        'Showing clearly labelled sample preview jobs because live Supabase credentials are not yet configured.',
    },
    common: {
      dailyWage: 'Daily Wage',
      perDay: '/ day',
      applyNow: 'Apply Now',
      saveJob: 'Save Job',
      saved: 'Saved',
      viewDetails: 'View Job',
      emergencyBadge: 'Urgent / Today',
      verifiedEmployer: 'Verified Employer',
      unverifiedEmployer: 'Verification Pending',
      samplePreviewBadge: 'Sample Preview Data',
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
      subtitle: 'Kannada • English • Hindi Support',
      placeholder: 'Ask about nearby jobs, wages, or safety...',
      send: 'Send',
      disclaimer:
        'Shows only real database jobs & verified badges. Never fabricates employer status.',
    },
  },
  kn: {
    brandName: 'ಉದ್ಯೋಗಮಿತ್ರ',
    tagline: 'ಕೌಶಲ್ಯಗಳನ್ನು ಜೋಡಿಸುತ್ತೇವೆ. ಅವಕಾಶಗಳನ್ನು ಸೃಷ್ಟಿಸುತ್ತೇವೆ.',
    nav: {
      findJobs: 'ಕೆಲಸ ಹುಡುಕಿ',
      howItWorks: 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      about: 'ನಮ್ಮ ಬಗ್ಗೆ',
      help: 'ಸಹಾಯ',
      setup: 'ಸೆಟಪ್ ಸ್ಥಿತಿ',
      login: 'ಲಾಗಿನ್',
      register: 'ಉಚಿತ ನೋಂದಣಿ',
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      notifications: 'ಸೂಚನೆಗಳು',
      savedJobs: 'ಉಳಿಸಿದ ಕೆಲಸಗಳು',
      settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      logout: 'ಲಾಗ್ ಔಟ್',
    },
    hero: {
      badge: 'ಭಾರತದ ದಿನಗೂಲಿ ಕಾರ್ಮಿಕರಿಗಾಗಿ AI ಉದ್ಯೋಗ ವೇದಿಕೆ',
      title: 'ನಿಮ್ಮ ಹತ್ತಿರದ ನಂಬಿಕಸ್ತ ಕೆಲಸವನ್ನು ಸುಲಭವಾಗಿ ಹುಡುಕಿ.',
      subtitle:
        'ಕಾರ್ಮಿಕರು, ಗುತ್ತಿಗೆದಾರರು, ಅಂಗಡಿಗಳು, ಕೃಷಿ ಮತ್ತು ಕಾರ್ಖಾನೆಗಳಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ. ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ಧ್ವನಿ ಅಥವಾ ಪಿನ್‌ಕೋಡ್ ಮೂಲಕ ಹುಡುಕಿ.',
      searchPlaceholder: 'ಕೌಶಲ್ಯ ಅಥವಾ ಕೆಲಸ ಹುಡುಕಿ (ಉದಾ: ಮೇಸ್ತ್ರಿ, ಪೇಂಟಿಂಗ್)',
      locationPlaceholder: 'ಜಿಲ್ಲೆ, ನಗರ, ಗ್ರಾಮ ಅಥವಾ ಪಿನ್ ಕೋಡ್',
      searchBtn: 'ಕೆಲಸ ಹುಡುಕಿ',
      voiceSearchBtn: 'ಮಾತಿನ ಮೂಲಕ ಹುಡುಕಿ',
      workerCta: 'ನನಗೆ ಕೆಲಸ ಬೇಕು (ಕಾರ್ಮಿಕ)',
      employerCta: 'ಕೆಲಸಗಾರರು ಬೇಕು (ಉದ್ಯೋಗದಾತ)',
    },
    sections: {
      popularCategories: 'ಪ್ರಮುಖ ದಿನಗೂಲಿ ಮತ್ತು ಕೌಶಲ್ಯ ವಿಭಾಗಗಳು',
      howItWorks: 'ಉದ್ಯೋಗಮಿತ್ರ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?',
      workerBenefits: 'ಕಾರ್ಮಿಕರಿಗೆ ಪ್ರಮುಖ ಲಾಭಗಳು',
      employerBenefits: 'ಉದ್ಯೋಗದಾತರಿಗೆ ಪ್ರಮುಖ ಲಾಭಗಳು',
      aiMatchingTitle: 'ಪಾರದರ್ಶಕ AI ಕೆಲಸ ಹೊಂದಾಣಿಕೆ',
      liveStatsTitle: 'ವೇದಿಕೆಯ ಅಂಕಿಅಂಶಗಳು',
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
      viewDetails: 'ವಿವರ ನೋಡಿ',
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
      subtitle: 'ಕನ್ನಡ • English • हिन्दी ಸಹಾಯ',
      placeholder: 'ಹತ್ತಿರದ ಕೆಲಸ, ಸಂಬಳ ಅಥವಾ ಸುರಕ್ಷತೆ ಬಗ್ಗೆ ಕೇಳಿ...',
      send: 'ಕಳುಹಿಸಿ',
      disclaimer: 'ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿರುವ ನಿಜವಾದ ಕೆಲಸಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ.',
    },
  },
  hi: {
    brandName: 'उद्योगमित्र',
    tagline: 'कौशल को जोड़ें। अवसरों का निर्माण करें।',
    nav: {
      findJobs: 'काम खोजें',
      howItWorks: 'कैसे काम करता है',
      about: 'हमारे बारे में',
      help: 'सहायता',
      setup: 'सेटअप स्थिति',
      login: 'लॉग इन',
      register: 'मुफ़्त जुड़ें',
      dashboard: 'डैशबोर्ड',
      notifications: 'सूचनाएं',
      savedJobs: 'सहेजे गए काम',
      settings: 'सेटिंग्स',
      logout: 'लॉग आउट',
    },
    hero: {
      badge: 'भारत के दैनिक वेतन श्रमिकों के लिए AI रोजगार मंच',
      title: 'अपने पास भरोसेमंद रोज़गार आसानी और सुरक्षा से पाएं।',
      subtitle:
        'श्रमिकों, ठेकेदारों, दुकानों, खेतों और कारखानों के लिए बनाया गया। कन्नड़, अंग्रेजी और हिंदी में आवाज़ या पिन कोड से काम खोजें।',
      searchPlaceholder: 'कौशल या काम खोजें (जैसे राजमिस्त्री, पेंटिंग)',
      locationPlaceholder: 'ज़िला, शहर, गाँव या पिन कोड',
      searchBtn: 'काम खोजें',
      voiceSearchBtn: 'बोलकर खोजें',
      workerCta: 'मुझे काम चाहिए (श्रमिक)',
      employerCta: 'मुझे कर्मचारी चाहिए (नियोक्ता)',
    },
    sections: {
      popularCategories: 'लोकप्रिय दैनिक वेतन और कौशल श्रेणियाँ',
      howItWorks: 'उद्योगमित्र 3 आसान चरणों में कैसे काम करता है',
      workerBenefits: 'श्रमिक उद्योगमित्र पर भरोसा क्यों करते हैं',
      employerBenefits: 'नियोक्ता और ठेकेदार यहाँ से भर्ती क्यों करते हैं',
      aiMatchingTitle: 'पारदर्शी AI जॉब मैचिंग',
      liveStatsTitle: 'प्लेटफ़ॉर्म गतिविधि',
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
      viewDetails: 'विवरण देखें',
      emergencyBadge: 'तुरंत / आज',
      verifiedEmployer: 'सत्यापित नियोक्ता',
      unverifiedEmployer: 'सत्यापन लंबित',
      samplePreviewBadge: 'सैंपल प्रीव्यू डेटा',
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
      subtitle: 'ಕನ್ನಡ • English • हिन्दी सहायता',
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
