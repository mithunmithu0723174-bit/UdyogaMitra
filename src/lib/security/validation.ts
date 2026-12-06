import { z } from 'zod';

export const registerSchema = z.object({
  role: z.enum(['worker', 'employer']),
  fullName: z.string().trim().min(2).max(120),
  mobileNumber: z.string().trim().min(10).max(16),
  email: z.string().trim().email().optional().or(z.literal('')),
  password: z.string().min(8).max(128),
  preferredLanguage: z.enum(['en', 'kn', 'hi']).default('en'),
  // Employer registration extras
  businessName: z.string().trim().max(160).optional(),
  ownerName: z.string().trim().max(120).optional(),
  businessCategory: z.string().trim().max(80).optional(),
  businessLocation: z.string().trim().max(180).optional(),
  businessAddress: z.string().trim().max(300).optional(),
  // Worker registration extras
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  cityOrVillage: z.string().trim().max(100).optional(),
  expectedDailyWage: z.coerce.number().int().min(0).max(20000).optional(),
});

export const workerProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  mobileNumber: z.string().trim().min(10).max(16).optional(),
  preferredLanguage: z.enum(['en', 'kn', 'hi']).optional(),
  age: z.coerce.number().int().min(18).max(85).nullable().optional(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).nullable().optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  cityOrVillage: z.string().trim().max(100).optional(),
  currentLocationApprox: z.string().trim().max(160).optional(),
  preferredWorkLocation: z.string().trim().max(160).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  preferredRadiusKm: z.coerce.number().int().min(1).max(150).optional(),
  experienceYears: z.coerce.number().min(0).max(65).optional(),
  previousExperience: z.string().trim().max(1500).optional(),
  expectedDailyWage: z.coerce.number().int().min(0).max(20000).nullable().optional(),
  preferredJobCategoryId: z.string().uuid().nullable().optional(),
  availableDays: z.array(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])).optional(),
  isAvailable: z.boolean().optional(),
  languagesKnown: z.array(z.string().trim().max(20)).max(10).optional(),
  bioAiEnhanced: z.string().trim().max(1500).nullable().optional(),
  skillIds: z.array(z.string().uuid()).max(25).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'bank_transfer']).optional(),
  upiId: z.string().trim().max(80).optional(),
  bankAccountLast4: z.string().regex(/^[0-9]{4}$/).optional().or(z.literal('')),
  ifscCode: z.string().trim().max(15).optional(),
});

export const employerProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  preferredLanguage: z.enum(['en', 'kn', 'hi']).optional(),
  businessName: z.string().trim().min(2).max(160),
  ownerName: z.string().trim().min(2).max(120),
  mobileNumber: z.string().trim().min(10).max(16),
  email: z.string().trim().email().optional().or(z.literal('')),
  businessCategory: z.string().trim().min(2).max(80),
  businessLocation: z.string().trim().min(2).max(180),
  businessAddress: z.string().trim().min(4).max(300),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const jobPostingSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(3000),
  categoryId: z.string().uuid().nullable().optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
  workersNeeded: z.coerce.number().int().min(1).max(500),
  dailyWageMin: z.coerce.number().int().min(100).max(25000),
  dailyWageMax: z.coerce.number().int().min(100).max(30000),
  workLocation: z.string().trim().min(2).max(200),
  state: z.string().trim().max(80).default('Karnataka'),
  district: z.string().trim().min(2).max(80),
  cityOrVillage: z.string().trim().min(2).max(100),
  pinCode: z.string().regex(/^[1-9][0-9]{5}$/).optional().or(z.literal('')),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  jobType: z.enum(['daily_wage', 'short_term', 'contract', 'seasonal', 'full_time_local']),
  workingHours: z.string().trim().min(3).max(80),
  startDate: z.string().optional().nullable(),
  durationText: z.string().trim().min(1).max(80),
  foodProvided: z.boolean().default(false),
  accommodationProvided: z.boolean().default(false),
  experienceRequired: z.enum(['none', '1_plus_years', '3_plus_years', '5_plus_years']),
  contactPhone: z.string().trim().min(10).max(16),
  isEmergency: z.boolean().default(false),
}).refine((data) => data.dailyWageMax >= data.dailyWageMin, {
  message: 'Maximum daily wage must be greater than or equal to minimum daily wage.',
  path: ['dailyWageMax'],
});

export const applicationCreateSchema = z.object({
  jobId: z.string().uuid(),
  coverNote: z.string().trim().max(800).optional(),
  proposedDailyWage: z.coerce.number().int().min(50).max(30000).optional().nullable(),
});

export const applicationStatusUpdateSchema = z.object({
  status: z.enum(['viewed', 'shortlisted', 'accepted', 'rejected', 'withdrawn', 'completed']),
  employerNotes: z.string().trim().max(500).optional(),
});

export const reportCreateSchema = z.object({
  targetType: z.enum(['job', 'employer', 'worker', 'message']),
  targetId: z.string().uuid(),
  reason: z.enum([
    'fraud_or_scam',
    'fake_wage',
    'unsafe_workplace',
    'harassment',
    'spam',
    'impersonation',
    'other',
  ]),
  description: z.string().trim().min(5).max(1500),
});

export const messageCreateSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export const uuidParamSchema = z.string().uuid();

export const shareTokenSchema = z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/);

export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  password: z.string().min(6).max(128),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  phoneOrEmail: z.string().trim().min(5).max(120),
  subject: z.string().trim().max(120).optional(),
  message: z.string().trim().min(5).max(1500),
});

export const jobUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(10).max(3000).optional(),
    requiredSkills: z.array(z.string().trim().min(1).max(60)).min(1).max(20).optional(),
    workersNeeded: z.coerce.number().int().min(1).max(500).optional(),
    dailyWageMin: z.coerce.number().int().min(100).max(25000).optional(),
    dailyWageMax: z.coerce.number().int().min(100).max(30000).optional(),
    workLocation: z.string().trim().min(2).max(200).optional(),
    isEmergency: z.boolean().optional(),
    status: z.enum(['open', 'filled', 'paused', 'closed', 'removed']).optional(),
  })
  .refine(
    (data) =>
      data.dailyWageMin == null ||
      data.dailyWageMax == null ||
      data.dailyWageMax >= data.dailyWageMin,
    {
      message: 'Maximum daily wage must be greater than or equal to minimum daily wage.',
      path: ['dailyWageMax'],
    }
  );

export const aiChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  language: z.enum(['en', 'kn', 'hi']).default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional(),
});

export const otpGuardSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  countryCode: z.enum(['IN', 'AE', 'SG', 'SA', 'MY', 'GB', 'US']).default('IN'),
  intent: z.enum(['login', 'register']).default('login'),
  action: z.enum(['otp_login', 'otp_register']).default('otp_login'),
  captchaToken: z.string().trim().max(4096).optional(),
  challengeToken: z.string().trim().max(512).optional(),
  challengeAnswer: z.string().trim().max(20).optional(),
});

export const otpCompleteSchema = z.object({
  intent: z.enum(['login', 'register']).default('login'),
  role: z.enum(['worker', 'employer']).optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  preferredLanguage: z.enum(['en', 'kn', 'hi']).optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  cityOrVillage: z.string().trim().max(100).optional(),
  expectedDailyWage: z.coerce.number().int().min(0).max(20000).optional().nullable(),
  businessName: z.string().trim().max(160).optional(),
  ownerName: z.string().trim().max(120).optional(),
  businessCategory: z.string().trim().max(80).optional(),
  businessLocation: z.string().trim().max(180).optional(),
  businessAddress: z.string().trim().max(300).optional(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
});

export const adminWorkerPatchSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  mobileNumber: z.string().trim().max(20).nullable().optional(),
  district: z.string().trim().max(80).optional(),
  cityOrVillage: z.string().trim().max(100).optional(),
  expectedDailyWage: z.coerce.number().int().min(0).max(25000).nullable().optional(),
  isAvailable: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  verificationNotes: z.string().trim().max(400).nullable().optional(),
  isSuspended: z.boolean().optional(),
  suspensionReason: z.string().trim().max(400).optional(),
});

export const adminEmployerPatchSchema = z.object({
  businessName: z.string().trim().min(2).max(160).optional(),
  ownerName: z.string().trim().min(2).max(120).optional(),
  businessCategory: z.string().trim().max(80).optional(),
  businessLocation: z.string().trim().max(180).optional(),
  businessAddress: z.string().trim().max(300).optional(),
  district: z.string().trim().max(80).optional(),
  verificationBadge: z.boolean().optional(),
  verificationStatus: z.enum(['unverified', 'pending', 'verified', 'rejected']).optional(),
  isSuspended: z.boolean().optional(),
  suspensionReason: z.string().trim().max(400).optional(),
});

export const adminJobPatchSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(10).max(3000).optional(),
    dailyWageMin: z.coerce.number().int().min(100).max(25000).optional(),
    dailyWageMax: z.coerce.number().int().min(100).max(30000).optional(),
    workLocation: z.string().trim().min(2).max(200).optional(),
    district: z.string().trim().min(2).max(80).optional(),
    status: z
      .enum(['open', 'pending_review', 'rejected', 'filled', 'paused', 'closed', 'removed'])
      .optional(),
    moderationNotes: z.string().trim().max(500).nullable().optional(),
    isEmergency: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.dailyWageMin == null ||
      data.dailyWageMax == null ||
      data.dailyWageMax >= data.dailyWageMin,
    {
      message: 'Maximum daily wage must be greater than or equal to minimum daily wage.',
      path: ['dailyWageMax'],
    }
  );

export const adminSettingsSchema = z.object({
  requireJobApproval: z.boolean(),
  requireEmployerVerificationToPost: z.boolean(),
  allowWorkerRegistration: z.boolean(),
  allowEmployerRegistration: z.boolean(),
  maintenanceBannerEnabled: z.boolean(),
  supportEmail: z.string().trim().email().max(120),
  supportPhone: z.string().trim().min(6).max(32),
});
