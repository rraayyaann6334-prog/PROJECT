import type { Metadata } from 'next';
import './globals.css';
import AppNavbar from '@/components/layout/AppNavbar';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'ResearchMate | Local Scientific Visualization & Figure Platform',
  description:
    'Local AI-powered research visualization, scientific figure generation, machine learning evaluation, and statistical analysis platform.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F7F2] text-[#111111] antialiased">
        <Suspense fallback={<div className="h-14 bg-[#111111]" />}>
          <AppNavbar />
        </Suspense>
        <Suspense fallback={<div className="p-8 text-center text-xs font-mono">Loading workspace...</div>}>
          <main>{children}</main>
        </Suspense>
      </body>
    </html>
  );
}
