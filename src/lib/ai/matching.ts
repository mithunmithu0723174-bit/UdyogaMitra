import { generateText, Output } from 'ai';
import { z } from 'zod';
import { calculateDistanceKm } from '@/lib/utils/sanitize';
import { compareWageWithMarket } from '@/lib/utils/completion';
import type {
  ExperienceRequirement,
  Job,
  MatchEvaluation,
  SupportedLanguage,
  WorkerPublicSummary,
} from '@/types/domain';

export interface WorkerMatchInput {
  skills: string[];
  district?: string | null;
  cityOrVillage?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  preferredRadiusKm?: number;
  expectedDailyWage?: number | null;
  experienceYears?: number;
  isAvailable?: boolean;
  availableDays?: string[];
  previousExperience?: string;
}

const EXP_MIN_YEARS: Record<ExperienceRequirement, number> = {
  none: 0,
  '1_plus_years': 1,
  '3_plus_years': 3,
  '5_plus_years': 5,
};

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
}

function skillsOverlap(workerSkills: string[], requiredSkills: string[], jobContextText: string) {
  const normalizedWorker = workerSkills.map(normalizeToken).filter(Boolean);
  const workerWords = new Set(
    `${normalizedWorker.join(' ')} ${normalizeToken(jobContextText)}`.split(/\s+/).filter(Boolean)
  );

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of requiredSkills) {
    const normReq = normalizeToken(req);
    const reqTokens = normReq.split(/\s+/).filter((t) => t.length > 2);

    const exactOrSub = normalizedWorker.some(
      (ws) => ws === normReq || ws.includes(normReq) || normReq.includes(ws)
    );
    const tokenMatch =
      reqTokens.length > 0 && reqTokens.some((tok) => workerWords.has(tok));

    if (exactOrSub || tokenMatch) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  return { matchedSkills, missingSkills };
}

function buildLocalizedExplanation(params: {
  language: SupportedLanguage;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  distanceKm: number | null;
  sameDistrict: boolean;
  job: Job;
  wageStatus: 'above_market' | 'fair' | 'below_market';
}): string {
  const {
    language,
    score,
    matchedSkills,
    missingSkills,
    distanceKm,
    sameDistrict,
    job,
    wageStatus,
  } = params;

  const skillText =
    matchedSkills.length > 0
      ? matchedSkills.join(', ')
      : language === 'kn'
      ? 'ಸಾಮಾನ್ಯ ಕೆಲಸದ ಅನುಭವ'
      : language === 'hi'
      ? 'सामान्य कार्य अनुभव'
      : 'general readiness';

  const locText =
    distanceKm != null
      ? `${distanceKm} km`
      : sameDistrict
      ? job.district
      : job.work_location;

  if (language === 'kn') {
    const gapPart =
      missingSkills.length > 0
        ? ` ಹೆಚ್ಚುವರಿ ಕೌಶಲ್ಯ ಸಹಾಯಕವಾಗಬಹುದು: ${missingSkills.slice(0, 2).join(', ')}.`
        : '';
    return `${score}% ಹೊಂದಾಣಿಕೆ: ನಿಮ್ಮ ಕೌಶಲ್ಯ (${skillText}) ಈ ಕೆಲಸಕ್ಕೆ ಹೊಂದುತ್ತದೆ. ಸ್ಥಳ: ${locText}, ದಿನಗೂಲಿ: ₹${job.daily_wage_min}–₹${job.daily_wage_max}.${gapPart}`;
  }

  if (language === 'hi') {
    const gapPart =
      missingSkills.length > 0
        ? ` अतिरिक्त कौशल मददगार हो सकते हैं: ${missingSkills.slice(0, 2).join(', ')}.`
        : '';
    return `${score}% मिलान: आपका कौशल (${skillText}) इस काम से मेल खाता है। स्थान: ${locText}, दैनिक वेतन: ₹${job.daily_wage_min}–₹${job.daily_wage_max}.${gapPart}`;
  }

  const wagePhrase =
    wageStatus === 'above_market'
      ? 'pays above local category average'
      : wageStatus === 'fair'
      ? 'matches fair local wage benchmarks'
      : 'is slightly below category average';

  const gapPhrase =
    missingSkills.length > 0
      ? ` Helpful skill to grow: ${missingSkills.slice(0, 2).join(', ')}.`
      : ' All required skills are covered.';

  return `${score}% match based on ${skillText} near ${locText}; offered wage ₹${job.daily_wage_min}–₹${job.daily_wage_max}/day ${wagePhrase}.${gapPhrase}`;
}

export function evaluateWorkerJobMatch(
  worker: WorkerMatchInput,
  job: Job,
  language: SupportedLanguage = 'en'
): MatchEvaluation {
  // 1. Skills score (0 - 40)
  const required = job.required_skills.length > 0 ? job.required_skills : [job.category_name ?? job.title];
  const { matchedSkills, missingSkills } = skillsOverlap(
    worker.skills,
    required,
    worker.previousExperience ?? ''
  );

  const skillRatio = required.length > 0 ? matchedSkills.length / required.length : 0.5;
  const skillsScore = Math.round(skillRatio * 40);

  // 2. Location & Distance score (0 - 25)
  const distanceKm = calculateDistanceKm(
    worker.latitude,
    worker.longitude,
    job.latitude,
    job.longitude
  );
  const radius = worker.preferredRadiusKm ?? 20;
  const sameDistrict =
    Boolean(worker.district && job.district) &&
    worker.district!.toLowerCase().trim() === job.district.toLowerCase().trim();
  const sameCity =
    Boolean(worker.cityOrVillage && job.city_or_village) &&
    worker.cityOrVillage!.toLowerCase().trim() === job.city_or_village.toLowerCase().trim();

  let locationScore = 10;
  if (distanceKm != null) {
    if (distanceKm <= Math.min(5, radius)) locationScore = 25;
    else if (distanceKm <= radius) locationScore = 21;
    else if (distanceKm <= radius * 2) locationScore = 14;
    else locationScore = 6;
  } else if (sameCity) {
    locationScore = 25;
  } else if (sameDistrict) {
    locationScore = 21;
  } else if (
    worker.state &&
    job.state &&
    worker.state.toLowerCase().trim() === job.state.toLowerCase().trim()
  ) {
    locationScore = 13;
  }

  // 3. Wage score (0 - 20)
  let wageScore = 16;
  if (worker.expectedDailyWage && worker.expectedDailyWage > 0) {
    if (job.daily_wage_max >= worker.expectedDailyWage) {
      wageScore = 20;
    } else {
      const gapRatio = (worker.expectedDailyWage - job.daily_wage_max) / worker.expectedDailyWage;
      if (gapRatio <= 0.1) wageScore = 16;
      else if (gapRatio <= 0.25) wageScore = 11;
      else wageScore = 5;
    }
  }

  // 4. Availability & Experience score (0 - 15)
  const requiredMinYears = EXP_MIN_YEARS[job.experience_required] ?? 0;
  const workerExp = worker.experienceYears ?? 0;
  const expMet = workerExp >= requiredMinYears;
  const expScore = expMet ? 8 : Math.max(2, Math.round((workerExp / Math.max(1, requiredMinYears)) * 8));
  const availScore = worker.isAvailable === false ? 2 : 7;
  const availabilityScore = Math.min(15, expScore + availScore);

  const compatibilityScore = Math.min(
    99,
    Math.max(15, skillsScore + locationScore + wageScore + availabilityScore)
  );

  const wageBench = compareWageWithMarket(
    job.daily_wage_min,
    job.daily_wage_max,
    job.category_slug
  );

  const explanation = buildLocalizedExplanation({
    language,
    score: compatibilityScore,
    matchedSkills,
    missingSkills,
    distanceKm,
    sameDistrict,
    job,
    wageStatus: wageBench.status,
  });

  return {
    compatibilityScore,
    breakdown: {
      skillsScore,
      locationScore,
      wageScore,
      availabilityScore,
    },
    matchedSkills,
    missingSkills,
    explanation,
    engineSource: 'rule_based',
    wageComparison: wageBench.status,
  };
}

export async function enhanceTopMatchesWithAI(params: {
  worker: WorkerMatchInput;
  evaluations: Array<{ job: Job; match: MatchEvaluation }>;
  language: SupportedLanguage;
  model: Parameters<typeof generateText>[0]['model'] | null;
}): Promise<Array<{ job: Job; match: MatchEvaluation }>> {
  const { evaluations, language, model, worker } = params;
  if (!model || evaluations.length === 0) {
    return evaluations;
  }

  const topItems = evaluations.slice(0, 4);
  try {
    const langName = language === 'kn' ? 'Kannada' : language === 'hi' ? 'Hindi' : 'English';
    const { output } = await generateText({
      model,
      instructions:
        `You are the UdyogaMitra Job Matching Explainer. Write short, clear 1-2 sentence match explanations in ${langName} for daily-wage workers. Only cite facts provided in the input; never fabricate wages, locations, or verification status.`,
      output: Output.object({
        schema: z.object({
          explanations: z.array(
            z.object({
              jobId: z.string(),
              explanation: z.string(),
            })
          ),
        }),
      }),
      prompt: JSON.stringify({
        workerSkills: worker.skills,
        expectedDailyWage: worker.expectedDailyWage,
        workerDistrict: worker.district,
        candidates: topItems.map(({ job, match }) => ({
          jobId: job.id,
          title: job.title,
          location: job.work_location,
          wageRange: `₹${job.daily_wage_min}-₹${job.daily_wage_max}`,
          score: match.compatibilityScore,
          matchedSkills: match.matchedSkills,
          missingSkills: match.missingSkills,
        })),
      }),
      abortSignal: AbortSignal.timeout(7000),
    });

    const byId = new Map(output.explanations.map((item) => [item.jobId, item.explanation]));
    return evaluations.map(({ job, match }) => {
      const aiText = byId.get(job.id);
      if (!aiText) return { job, match };
      return {
        job,
        match: {
          ...match,
          explanation: aiText,
          engineSource: 'hybrid_ai',
        },
      };
    });
  } catch {
    // Safe deterministic fallback if AI API fails or times out
    return evaluations;
  }
}

export function scoreWorkerForJob(
  worker: WorkerPublicSummary,
  job: Job,
  language: SupportedLanguage = 'en'
): MatchEvaluation {
  return evaluateWorkerJobMatch(
    {
      skills: worker.skills,
      district: worker.district,
      cityOrVillage: worker.city_or_village,
      state: worker.state,
      expectedDailyWage: worker.expected_daily_wage,
      experienceYears: worker.experience_years,
      isAvailable: worker.is_available,
      availableDays: worker.available_days,
      previousExperience: worker.previous_experience,
    },
    job,
    language
  );
}
