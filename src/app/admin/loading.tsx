import React from 'react';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

export default function AdminLoading() {
  return (
    <DashboardSkeleton statusLabel="Verifying administrator RBAC & syncing platform telemetry..." />
  );
}
