import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  adminEmployerPatchSchema,
  adminJobPatchSchema,
  adminLoginSchema,
  adminSettingsSchema,
  adminWorkerPatchSchema,
  registerSchema,
} from '@/lib/security/validation';
import { POST as adminLoginPost } from '@/app/api/admin/auth/login/route';
import { GET as adminOverviewGet } from '@/app/api/admin/overview/route';
import { PATCH as adminWorkerPatch } from '@/app/api/admin/workers/[id]/route';
import { PATCH as adminEmployerPatch } from '@/app/api/admin/employers/[id]/route';
import {
  DELETE as adminJobDelete,
  PATCH as adminJobPatch,
} from '@/app/api/admin/jobs/[id]/route';
import {
  GET as adminSettingsGet,
  POST as adminSettingsPost,
} from '@/app/api/admin/settings/route';
import { PATCH as adminUserPatch } from '@/app/api/admin/users/[id]/route';
import { PATCH as adminVerificationPatch } from '@/app/api/admin/verifications/[id]/route';
import { PATCH as adminReportPatch } from '@/app/api/admin/reports/[id]/route';
import { POST as adminAnnouncementPost } from '@/app/api/admin/announcements/route';
import { GET as adminExportGet } from '@/app/api/admin/export/route';
import AdminLoginPage from '@/app/admin/login/page';
import ForgotPasswordPage from '@/app/forgot-password/page';
import ResetPasswordPage from '@/app/reset-password/page';
import { GET as authCallbackGet } from '@/app/auth/callback/route';
import { AdminSwitchAccountButton } from '@/components/auth/AdminSwitchAccountButton';
import { mapSupabaseOtpError } from '@/components/auth/PhoneOtpAuthCard';
import { getAuthEmailRedirectOrigin } from '@/lib/utils/navigation';
import { AdminDashboardClient } from '@/components/dashboards/AdminDashboardClient';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { HeroSlider } from '@/components/home/HeroSlider';
import { LandingClient } from '@/components/home/LandingClient';
import {
  SAMPLE_PREVIEW_JOBS,
  SAMPLE_PREVIEW_WORKERS,
  SEED_CATEGORIES,
} from '@/lib/data/seed-taxonomy';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

const SAMPLE_UUID = '00000000-0000-4000-8000-000000000001';

describe('Admin Access RBAC Security & Enterprise Frontend', () => {
  it('blocks self-registration as admin and validates admin governance schemas', () => {
    const regAsAdmin = registerSchema.safeParse({
      role: 'admin',
      fullName: 'Malicious User',
      mobileNumber: '9876543210',
      password: 'Password123',
      preferredLanguage: 'en',
    });
    expect(regAsAdmin.success).toBe(false);

    expect(
      adminLoginSchema.safeParse({
        email: 'admin@udyogamitra.in',
        password: 'StrongPassword1',
      }).success
    ).toBe(true);
    expect(
      adminLoginSchema.safeParse({ email: 'bad-email', password: '123' }).success
    ).toBe(false);

    expect(
      adminWorkerPatchSchema.safeParse({
        fullName: 'Raghavendra M',
        district: 'Bengaluru Urban',
        expectedDailyWage: 900,
        isVerified: true,
      }).success
    ).toBe(true);

    expect(
      adminEmployerPatchSchema.safeParse({
        businessName: 'Cauvery Civil Contractors',
        verificationBadge: true,
        verificationStatus: 'verified',
      }).success
    ).toBe(true);

    expect(
      adminJobPatchSchema.safeParse({
        title: 'Plumbing Repair Assistant',
        dailyWageMin: 900,
        dailyWageMax: 700,
      }).success
    ).toBe(false);

    expect(
      adminSettingsSchema.safeParse({
        requireJobApproval: true,
        requireEmployerVerificationToPost: false,
        allowWorkerRegistration: true,
        allowEmployerRegistration: true,
        maintenanceBannerEnabled: false,
        supportEmail: 'support@udyogamitra.in',
        supportPhone: '+91 80000 00000',
      }).success
    ).toBe(true);
  });

  it('rejects malformed requests on POST /api/admin/auth/login with 400 or 503', async () => {
    const res = await adminLoginPost(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email', password: '123' }),
      })
    );
    expect([400, 429, 503]).toContain(res.status);
  });

  it('blocks unauthenticated requests across every protected /api/admin endpoint', async () => {
    const context = { params: Promise.resolve({ id: SAMPLE_UUID }) };

    const responses = await Promise.all([
      adminOverviewGet(),
      adminWorkerPatch(
        new Request(`http://localhost:3000/api/admin/workers/${SAMPLE_UUID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isVerified: true }),
        }),
        context
      ),
      adminEmployerPatch(
        new Request(`http://localhost:3000/api/admin/employers/${SAMPLE_UUID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ verificationBadge: true }),
        }),
        context
      ),
      adminJobPatch(
        new Request(`http://localhost:3000/api/admin/jobs/${SAMPLE_UUID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'removed' }),
        }),
        context
      ),
      adminJobDelete(
        new Request(`http://localhost:3000/api/admin/jobs/${SAMPLE_UUID}`, {
          method: 'DELETE',
        }),
        context
      ),
      adminSettingsGet(),
      adminSettingsPost(
        new Request('http://localhost:3000/api/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requireJobApproval: true }),
        })
      ),
      adminUserPatch(
        new Request(`http://localhost:3000/api/admin/users/${SAMPLE_UUID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isSuspended: true }),
        }),
        context
      ),
      adminVerificationPatch(
        new Request(`http://localhost:3000/api/admin/verifications/${SAMPLE_UUID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision: 'approved' }),
        }),
        context
      ),
      adminReportPatch(
        new Request(`http://localhost:3000/api/admin/reports/${SAMPLE_UUID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'resolved' }),
        }),
        context
      ),
      adminAnnouncementPost(
        new Request('http://localhost:3000/api/admin/announcements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Test', message: 'Maintenance test', enabled: false }),
        })
      ),
      adminExportGet(new Request('http://localhost:3000/api/admin/export?type=jobs')),
    ]);

    for (const res of responses) {
      expect([401, 403, 503]).toContain(res.status);
    }
  });

  it('renders dedicated /admin/login portal and AdminDashboardClient governance UI', () => {
    const loginHtml = renderToStaticMarkup(React.createElement(AdminLoginPage));
    expect(loginHtml).toContain('Administrator Sign In');
    expect(loginHtml).toContain('Restricted Governance Portal');
    expect(loginHtml).toContain('admin_roles');
    expect(loginHtml).toContain('Standard Login');
    expect(loginHtml).toContain('Show password');
    expect(loginHtml).toContain('Reset Password');
    expect(loginHtml).toContain('First-Time Admin Setup Guide');
    expect(loginHtml).toContain('admin-stitch-shell');
    expect(loginHtml).toContain('data-admin-theme="obsidian-emerald"');

    const dashHtml = renderToStaticMarkup(
      React.createElement(AdminDashboardClient, {
        adminEmail: 'gov-admin@udyogamitra.in',
        adminName: 'Lead Platform Admin',
      })
    );
    expect(dashHtml).toContain('admin-stitch-shell');
    expect(dashHtml).toContain('Admin Command');
    expect(dashHtml).toContain('Verified RBAC Admin Console');
    expect(dashHtml).toContain('UdyogaMitra Platform Governance');
    expect(dashHtml).toContain('gov-admin@udyogamitra.in');
    expect(dashHtml).toContain('Emerald');
    expect(dashHtml).toContain('Indigo');
    expect(dashHtml).toContain('Charcoal');
    expect(dashHtml).toContain('aria-busy="true"');

    const populatedDashHtml = renderToStaticMarkup(
      React.createElement(AdminDashboardClient, {
        adminEmail: 'gov-admin@udyogamitra.in',
        adminName: 'Lead Platform Admin',
        initialData: {
          metrics: {
            totalWorkers: 42,
            totalEmployers: 12,
            activeJobs: 18,
            filledJobs: 7,
            pendingJobs: 3,
            completedWorkCount: 11,
            totalApplications: 64,
            successfulMatches: 19,
            pendingVerifications: 2,
            openReports: 1,
          },
          analytics: {
            popularCategories: [{ name: 'Construction', count: 10 }],
            locationActivity: [{ district: 'Bengaluru Urban', count: 14 }],
            demandedSkills: [{ skill: 'Brick Masonry', count: 9 }],
          },
          users: [],
          workers: [],
          employers: [],
          jobs: [],
          applications: [],
          verifications: [],
          reports: [],
          auditLogs: [],
          recentRegistrations: [],
          announcement: null,
        },
      })
    );
    expect(populatedDashHtml).toContain('Registered Workers');
    expect(populatedDashHtml).toContain('Pending Job Approvals');
    expect(populatedDashHtml).toContain('Workers');
    expect(populatedDashHtml).toContain('Employers');
    expect(populatedDashHtml).toContain('Applications');
    expect(populatedDashHtml).toContain('Pending Verifications &amp; Moderation');
    expect(populatedDashHtml).toContain('Settings &amp; Audit Log');
  });

  it('renders 4-slide HeroSlider and complete LandingClient homepage sequence', () => {
    const stats = {
      total_workers: 120,
      total_employers: 28,
      active_jobs: 45,
      demo_jobs: 4,
      total_applications: 210,
      successful_matches: 84,
      isLiveDatabase: true,
    };

    const sliderHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(HeroSlider, { stats })
      )
    );
    expect(sliderHtml).toContain('Connecting Skills With Opportunities.');
    expect(sliderHtml).toContain('Find Work');
    expect(sliderHtml).toContain('Hire Workers');
    expect(sliderHtml).toContain('Slide 1:');
    expect(sliderHtml).toContain('Slide 2: Your Next Opportunity Is Closer Than You Think.');
    expect(sliderHtml).toContain('Slide 3: The Right Skills. The Right People. The Right Job.');
    expect(sliderHtml).toContain('Slide 4: Your Skills Deserve Better Opportunities.');

    const landingHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(LandingClient, {
          stats,
          categories: SEED_CATEGORIES,
          jobs: SAMPLE_PREVIEW_JOBS,
          jobsSource: 'sample_preview',
          workers: SAMPLE_PREVIEW_WORKERS,
          workersSource: 'sample_preview',
          reviews: [],
          reviewsSource: 'sample_preview',
        })
      )
    );
    expect(landingHtml).toContain('Platform Activity Across Districts');
    expect(landingHtml).toContain('How UdyogaMitra Works');
    expect(landingHtml).toContain('Featured &amp; Recently Posted Jobs');
    expect(landingHtml).toContain('Recommended Skilled Tradespeople');
    expect(landingHtml).toContain('Frequently Asked Questions');
    expect(landingHtml).toContain('120');
  });

  it('renders admin switch control, recovery pages, auth callback guard, and Twilio 572006 mapping', async () => {
    const switchHtml = renderToStaticMarkup(React.createElement(AdminSwitchAccountButton));
    expect(switchHtml).toContain('Sign Out &amp; Switch to Admin Account');

    const forgotHtml = renderToStaticMarkup(React.createElement(ForgotPasswordPage));
    expect(forgotHtml).toContain('Reset Password');
    expect(forgotHtml).toContain('Send Reset Link');
    expect(forgotHtml).toContain('Admin Portal Sign In');

    const resetHtml = renderToStaticMarkup(React.createElement(ResetPasswordPage));
    expect(resetHtml).toContain('Set New Password');
    expect(resetHtml).toContain('Verifying recovery link...');

    const missingCodeRes = await authCallbackGet(
      new Request('http://localhost:3000/auth/callback')
    );
    expect(missingCodeRes.status).toBe(307);
    expect(missingCodeRes.headers.get('location')).toBe(
      'http://localhost:3000/login?error=auth_callback_failed'
    );

    const openRedirectRes = await authCallbackGet(
      new Request('http://localhost:3000/auth/callback?next=//evil.com')
    );
    expect(openRedirectRes.status).toBe(307);
    expect(openRedirectRes.headers.get('location')).not.toContain('evil.com');

    const expiredLinkRes = await authCallbackGet(
      new Request('http://localhost:3000/auth/callback?error=access_denied&error_code=otp_expired&next=/employer')
    );
    expect(expiredLinkRes.status).toBe(307);
    expect(expiredLinkRes.headers.get('location')).toBe(
      'http://localhost:3000/login?error=link_expired&next=%2Femployer'
    );

    const twilioErr = mapSupabaseOtpError(
      'Error sending confirmation OTP to provider: Invalid template name. Trial accounts can only use predefined SMS templates. (572006)'
    );
    expect(twilioErr).toContain('Error 572006');
    expect(twilioErr).toContain('predefined');

    const twilioTrialRecipientErr = mapSupabaseOtpError(
      'Error sending confirmation OTP to provider: No Twilio trial phone number is assigned for messaging to this destination number. Please add the to number as a verified recipient. (572002)'
    );
    expect(twilioTrialRecipientErr).toContain('Error 572002');
    expect(twilioTrialRecipientErr).toContain('Verified Caller IDs');

    const otpDisabledErr = mapSupabaseOtpError('Signups not allowed for otp');
    expect(otpDisabledErr).toContain('Allow new users to sign up');

    expect(getAuthEmailRedirectOrigin()).toBeTruthy();
  });
});
