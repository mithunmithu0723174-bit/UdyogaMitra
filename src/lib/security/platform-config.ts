export interface PlatformConfig {
  requireJobApproval: boolean;
  requireEmployerVerificationToPost: boolean;
  allowWorkerRegistration: boolean;
  allowEmployerRegistration: boolean;
  maintenanceBannerEnabled: boolean;
  supportEmail: string;
  supportPhone: string;
}

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  requireJobApproval: false,
  requireEmployerVerificationToPost: false,
  allowWorkerRegistration: true,
  allowEmployerRegistration: true,
  maintenanceBannerEnabled: false,
  supportEmail: 'support@udyogamitra.in',
  supportPhone: '+91 80000 00000',
};
