'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FolderKanban,
  Database,
  BarChart3,
  HardDrive,
  Settings,
  ShieldCheck,
  Cpu,
  Layers,
  Sparkles,
  Home,
} from 'lucide-react';

export default function AppNavbar() {
  const pathname = usePathname();
  const [aiStatus, setAiStatus] = useState<{
    online: boolean;
    provider: string;
    endpoint: string;
  }>({
    online: false,
    provider: 'offline_deterministic_engine',
    endpoint: 'http://localhost:11434',
  });

  useEffect(() => {
    fetch('/api/ai/status')
      .then((res) => res.json())
      .then((data) => {
        setAiStatus({
          online: data.online,
          provider: data.provider,
          endpoint: data.endpoint,
        });
      })
      .catch(() => {});
  }, []);

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/projects', label: 'Projects', icon: FolderKanban },
    { href: '/storage', label: 'Local Storage', icon: HardDrive },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#111111] text-white border-b-2 border-[#111111] shadow-sm select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-[#FFE500] text-[#111111] font-black flex items-center justify-center text-lg border border-black shadow-[1px_1px_0px_#FFFFFF]">
              RM
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold tracking-tight text-white text-base leading-none">
                RESEARCH<span className="text-[#FFE500]">MATE</span>
              </span>
              <span className="text-[9px] font-mono tracking-widest text-[#27C98A] uppercase">
                Local Scientific Platform
              </span>
            </div>
          </Link>

          {/* Offline / Localhost Badge */}
          <div className="hidden md:flex items-center gap-1.5 ml-4 px-2 py-0.5 bg-[#222222] border border-[#333333] text-[10px] font-mono text-neutral-300">
            <ShieldCheck className="w-3 h-3 text-[#27C98A]" />
            <span>LOCAL ONLY</span>
            <span className="text-neutral-500">•</span>
            <span className="text-[#FFE500]">localhost:3000</span>
          </div>
        </div>

        {/* Center Nav */}
        <nav className="flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? 'bg-[#FFE500] text-[#111111] border border-black shadow-[1px_1px_0px_#FFFFFF]'
                    : 'text-neutral-300 hover:text-white hover:bg-[#222222]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Status Indicators */}
        <div className="hidden lg:flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono border ${
              aiStatus.online
                ? 'bg-[#1b3a2b] text-[#27C98A] border-[#27C98A]'
                : 'bg-[#26261f] text-[#FFE500] border-[#555540]'
            }`}
            title={
              aiStatus.online
                ? `Ollama connected at ${aiStatus.endpoint}`
                : 'Local Heuristic Scientific Engine active (Ollama optional)'
            }
          >
            <Cpu className="w-3 h-3" />
            <span>
              {aiStatus.online ? 'OLLAMA ACTIVE' : 'OFFLINE AI ENGINE'}
            </span>
          </div>

          <Link
            href="/projects/new"
            className="px-3 py-1 bg-[#FFE500] text-[#111111] text-xs font-bold border border-black shadow-[2px_2px_0px_#FFFFFF] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-transform"
          >
            + NEW PROJECT
          </Link>
        </div>
      </div>
    </header>
  );
}

