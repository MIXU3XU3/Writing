"use client";

/**
 * app/page.tsx — Root: show landing page.
 * Authenticated users are redirected to /dashboard via this component.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { LandingPage } from '@/components/landing/LandingPage';

export default function Page() {
  const router      = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);

  useEffect(() => {
    if (currentUser) router.replace('/dashboard');
  }, [currentUser, router]);

  // Show landing even while checking auth (no flash for guests)
  return <LandingPage />;
}
