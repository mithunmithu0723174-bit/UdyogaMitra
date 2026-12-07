import React from 'react';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

export default function WorkerLoading() {
  return (
    <DashboardSkeleton statusLabel="Loading your skill profile & nearby job matches..." />
  );
}
