import { generateText } from 'ai';
import type { Job, SupportedLanguage } from '@/types/domain';
import { resolveLanguageModel } from '@/lib/ai/provider';

export interface AssistantRequestContext {
  message: string;
  language: SupportedLanguage;
  userRole: 'worker' | 'employer' | 'admin' | 'guest';
  userName?: string | null;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  liveJobs: Job[];
}

export interface AssistantReply {
  reply: string;
  engineSource: 'hybrid_ai' | 'rule_based';
  referencedJobs: Array<{
    id: string;
    title: string;
    location: string;
    wage: string;
    verifiedEmployer: boolean;
    isDemo: boolean;
  }>;
}

function summarizeJobsForGroundTruth(jobs: Job[]) {
  return jobs.slice(0, 8).map((j) => ({
    id: j.id,
    title: j.title,
    category: j.category_name ?? j.category_slug ?? 'General',
    location: `${j.work_location} (${j.district})`,
    wage: `₹${j.daily_wage_min}-₹${j.daily_wage_max}/day`,
    skills: j.required_skills,
    verifiedEmployer: Boolean(j.employer?.verification_badge),
    isDemoPreview: j.is_demo,
    isEmergency: j.is_emergency,
  }));
}

function findMatchingJobs(query: string, jobs: Job[]): Job[] {
  const q = query.toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);
  if (tokens.length === 0) return jobs.slice(0, 3);

  const scored = jobs.map((job) => {
    const haystack = `${job.title} ${job.description} ${job.work_location} ${job.district} ${
      job.category_name ?? ''
    } ${job.required_skills.join(' ')} ${job.pin_code ?? ''}`.toLowerCase();
    let hits = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) hits += 1;
    }
    return { job, hits };
  });

  const matched = scored
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .map((item) => item.job);

  return matched.length > 0 ? matched : jobs.slice(0, 3);
}

function buildGroundedFallbackReply(ctx: AssistantRequestContext): AssistantReply {
  const { message, language, liveJobs, userRole } = ctx;
  const q = message.toLowerCase();
  const topJobs = findMatchingJobs(message, liveJobs);

  const referencedJobs = topJobs.map((j) => ({
    id: j.id,
    title: j.title,
    location: j.work_location,
    wage: `₹${j.daily_wage_min}–₹${j.daily_wage_max}/day`,
    verifiedEmployer: Boolean(j.employer?.verification_badge),
    isDemo: j.is_demo,
  }));

  const isSafetyAsk = /safe|scam|fraud|fee|pay|money|trust|verify|ಸುರಕ್ಷತೆ|ಮೋಸ|सुरक्षा|धोखा/.test(q);
  const isProfileAsk = /profile|bio|resume|skill|ಪ್ರೊಫೈಲ್|ಕೌಶಲ್ಯ|प्रोफ़ाइल|कौशल/.test(q);
  const isEmployerAsk = userRole === 'employer' || /post job|hire|worker|description|ನೇಮಕ|कामगार|नियुक्ति/.test(q);

  if (language === 'kn') {
    if (isSafetyAsk) {
      return {
        reply:
          'ಉದ್ಯೋಗ ಸುರಕ್ಷತಾ ಸಲಹೆ: 1) ಕೆಲಸಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಯಾರಿಗೂ ಮುಂಗಡ ಹಣ ಅಥವಾ ನೋಂದಣಿ ಶುಲ್ಕ ನೀಡಬೇಡಿ. 2) ಉದ್ಯೋಗದಾತರ "ಪರಿಶೀಲಿಸಿದ ಬ್ಯಾಡ್ಜ್" (Verified Badge) ಇದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ. 3) ಕೆಲಸ ಆರಂಭಿಸುವ ಮೊದಲು ದಿನಗೂಲಿ ಮತ್ತು ಕೆಲಸದ ಸಮಯವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ. ಅನುಮಾನಾಸ್ಪದ ಜಾಹೀರಾತುಗಳನ್ನು "Report" ಬಟನ್ ಮೂಲಕ ವರದಿ ಮಾಡಿ.',
        engineSource: 'rule_based',
        referencedJobs: [],
      };
    }
    if (isProfileAsk) {
      return {
        reply:
          'ಉತ್ತಮ ಕಾರ್ಮಿಕ ಪ್ರೊಫೈಲ್ ರಚಿಸಲು: 1) ನಿಮ್ಮ ಮುಖ್ಯ ಕೌಶಲ್ಯಗಳನ್ನು (ಉದಾ: ಮೇಸ್ತ್ರಿ, ಪೇಂಟಿಂಗ್, ವೈರಿಂಗ್) ಸೇರಿಸಿ. 2) ನಿರೀಕ್ಷಿತ ದಿನಗೂಲಿ ಮತ್ತು ಕೆಲಸ ಮಾಡುವ ಜಿಲ್ಲೆಯನ್ನು ನಮೂದಿಸಿ. 3) "AI ಪ್ರೊಫೈಲ್ ಸುಧಾರಣೆ" ಬಟನ್ ಬಳಸಿ ಸರಳ ವಿವರಣೆ ಪಡೆಯಿರಿ.',
        engineSource: 'rule_based',
        referencedJobs: [],
      };
    }
    if (topJobs.length === 0) {
      return {
        reply:
          'ಪ್ರಸ್ತುತ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಸಕ್ರಿಯ ಉದ್ಯೋಗಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು "Find Jobs" ಪುಟದಲ್ಲಿ ಜಿಲ್ಲೆ ಅಥವಾ ಕೌಶಲ್ಯದ ಮೂಲಕ ಹುಡುಕಿ ಅಥವಾ ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ.',
        engineSource: 'rule_based',
        referencedJobs: [],
      };
    }
    const list = topJobs
      .map(
        (j, i) =>
          `${i + 1}. ${j.title} — ${j.work_location} (₹${j.daily_wage_min}–₹${j.daily_wage_max}/ದಿನ, ${
            j.employer?.verification_badge ? 'ಪರಿಶೀಲಿಸಿದ ಉದ್ಯೋಗದಾತ' : 'ಪರಿಶೀಲನೆ ಬಾಕಿ'
          }${j.is_demo ? ', ಮಾದರಿ ಪಟ್ಟಿ' : ''})`
      )
      .join('\n');
    return {
      reply: `ಪ್ರಸ್ತುತ ಲಭ್ಯವಿರುವ ಪ್ರಮುಖ ಕೆಲಸಗಳು:\n${list}\n\nಅರ್ಜಿ ಸಲ್ಲಿಸಲು "View Job" ಒತ್ತಿರಿ.`,
      engineSource: 'rule_based',
      referencedJobs,
    };
  }

  if (language === 'hi') {
    if (isSafetyAsk) {
      return {
        reply:
          'रोज़गार सुरक्षा सुझाव: 1) किसी भी काम के लिए कभी भी पहले पैसा या रजिस्ट्रेशन शुल्क न दें। 2) नियोक्ता के "Verified Badge" की जांच करें। 3) काम शुरू करने से पहले दैनिक वेतन और समय पक्का करें। किसी संदिग्ध जॉब की "Report" बटन से शिकायत करें।',
        engineSource: 'rule_based',
        referencedJobs: [],
      };
    }
    if (isProfileAsk) {
      return {
        reply:
          'मज़बूत श्रमिक प्रोफ़ाइल बनाने के लिए: 1) अपने सभी कौशल चुनें। 2) अपना ज़िला, अपेक्षित दैनिक वेतन और उपलब्ध दिन भरें। 3) डैशबोर्ड में "AI Profile Enhancer" से साफ विवरण तैयार करें।',
        engineSource: 'rule_based',
        referencedJobs: [],
      };
    }
    if (topJobs.length === 0) {
      return {
        reply:
          'अभी डेटाबेस में कोई सक्रिय काम उपलब्ध नहीं है। कृपया "Find Jobs" में दूसरे ज़िले या पिन कोड से खोजें।',
        engineSource: 'rule_based',
        referencedJobs: [],
      };
    }
    const list = topJobs
      .map(
        (j, i) =>
          `${i + 1}. ${j.title} — ${j.work_location} (₹${j.daily_wage_min}–₹${j.daily_wage_max}/दिन, ${
            j.employer?.verification_badge ? 'सत्यापित नियोक्ता' : 'सत्यापन लंबित'
          }${j.is_demo ? ', सैंपल डेटा' : ''})`
      )
      .join('\n');
    return {
      reply: `डेटाबेस में उपलब्ध संबंधित काम:\n${list}\n\nआवेदन करने के लिए किसी भी काम को खोलें।`,
      engineSource: 'rule_based',
      referencedJobs,
    };
  }

  // English grounded fallback
  if (isSafetyAsk) {
    return {
      reply:
        'Employment Safety Checklist: 1) Never pay registration or placement fees — UdyogaMitra is free for workers. 2) Check whether an employer carries a Verified Badge approved by an admin. 3) Agree on daily wage, working hours, and food/stay before travel. 4) Use Digital Work Completion Confirmation and report suspicious listings immediately.',
      engineSource: 'rule_based',
      referencedJobs: [],
    };
  }

  if (isEmployerAsk) {
    return {
      reply:
        'Hiring Tip for Employers: Include clear daily wage range (₹/day), exact site area/district, working hours, whether food or stay is provided, and 2–4 specific skills (e.g., Brick Masonry, Tile Fixing). Verified employers receive higher trust and faster worker applications.',
      engineSource: 'rule_based',
      referencedJobs: [],
    };
  }

  if (isProfileAsk) {
    return {
      reply:
        'To boost your job match score: 1) Add all your trade skills in your Worker Profile. 2) Set your approximate work location, preferred radius, and expected daily wage. 3) Keep your availability toggle ON and add a photo so employers trust your profile.',
      engineSource: 'rule_based',
      referencedJobs: [],
    };
  }

  if (topJobs.length === 0) {
    return {
      reply:
        'There are currently no matching open jobs in the database for that query. Try browsing all categories on the Find Jobs page or checking your location radius.',
      engineSource: 'rule_based',
      referencedJobs: [],
    };
  }

  const lines = topJobs
    .map(
      (j, i) =>
        `${i + 1}. ${j.title} in ${j.work_location} — ₹${j.daily_wage_min}–₹${j.daily_wage_max}/day (${
          j.employer?.verification_badge ? 'Verified Employer' : 'Verification Pending'
        }${j.is_demo ? ', Sample Preview' : ''})`
    )
    .join('\n');

  return {
    reply: `Here are matching jobs from the UdyogaMitra database:\n${lines}\n\nAsk me about wages, required skills, profile tips, or workplace safety anytime.`,
    engineSource: 'rule_based',
    referencedJobs,
  };
}

export async function generateAssistantReply(
  ctx: AssistantRequestContext
): Promise<AssistantReply> {
  const { model } = resolveLanguageModel();
  const topJobs = findMatchingJobs(ctx.message, ctx.liveJobs);
  const groundedSummary = summarizeJobsForGroundTruth(ctx.liveJobs);

  if (!model) {
    return buildGroundedFallbackReply(ctx);
  }

  const langName =
    ctx.language === 'kn' ? 'Kannada (ಕನ್ನಡ)' : ctx.language === 'hi' ? 'Hindi (हिन्दी)' : 'English';

  try {
    const { text } = await generateText({
      model,
      instructions: `You are the UdyogaMitra Assistant ("Connecting Skills. Creating Opportunities."), helping daily-wage workers and local employers in India.
STRICT GROUNDING & SAFETY RULES:
1. Reply in ${langName} using simple, respectful, easy-to-read language suitable for users with limited digital literacy.
2. ONLY mention jobs that appear in DATABASE_JOBS below. NEVER invent job listings, phone numbers, or wages.
3. NEVER say an employer is verified unless "verifiedEmployer": true in DATABASE_JOBS.
4. If DATABASE_JOBS shows "isDemoPreview": true, mention clearly that those listings are sample previews.
5. Include practical safety advice if relevant (never pay upfront fees, confirm wage & hours before work).
6. Keep responses concise (under 180 words).

User Role: ${ctx.userRole}
DATABASE_JOBS: ${JSON.stringify(groundedSummary)}`,
      prompt: [
        ...(ctx.history ?? []).slice(-6).map((m) => `${m.role.toUpperCase()}: ${m.content}`),
        `USER: ${ctx.message}`,
      ].join('\n'),
      abortSignal: AbortSignal.timeout(9000),
    });

    return {
      reply: text.trim() || buildGroundedFallbackReply(ctx).reply,
      engineSource: 'hybrid_ai',
      referencedJobs: topJobs.map((j) => ({
        id: j.id,
        title: j.title,
        location: j.work_location,
        wage: `₹${j.daily_wage_min}–₹${j.daily_wage_max}/day`,
        verifiedEmployer: Boolean(j.employer?.verification_badge),
        isDemo: j.is_demo,
      })),
    };
  } catch {
    return buildGroundedFallbackReply(ctx);
  }
}
