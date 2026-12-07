import React from 'react';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

export default function EmployerLoading() {
  return (
    <DashboardSkeleton statusLabel="Loading your job postings, applicants & worker directory..." />
  );
}
