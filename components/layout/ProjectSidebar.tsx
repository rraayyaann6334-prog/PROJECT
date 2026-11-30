'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Layers,
  Database,
  Sparkles,
  BarChart3,
  Image as ImageIcon,
  BrainCircuit,
  Bot,
  FileText,
  ArrowLeft,
  ChevronRight,
  Bookmark,
} from 'lucide-react';

interface ProjectSidebarProps {
  projectId: string;
  projectTitle: string;
  targetJournal: string;
  fieldOfStudy: string;
}

export default function ProjectSidebar({
  projectId,
  projectTitle,
  targetJournal,
  fieldOfStudy,
}: ProjectSidebarProps) {
  const pathname = usePathname();

  const links = [
    {
      href: `/projects/${projectId}`,
      label: 'Project Overview',
      icon: Layers,
      exact: true,
    },
    {
      href: `/projects/${projectId}/datasets`,
      label: 'Datasets & Explorer',
      icon: Database,
      exact: false,
    },
    {
      href: `/projects/${projectId}/analysis`,
      label: 'Statistical Analysis',
      icon: BarChart3,
      exact: false,
    },
    {
      href: `/projects/${projectId}/figures`,
      label: 'Research Figure Studio',
      icon: ImageIcon,
      exact: false,
    },
    {
      href: `/projects/${projectId}/ml`,
      label: 'Machine Learning Lab',
      icon: BrainCircuit,
      exact: false,
    },
    {
      href: `/projects/${projectId}/ai`,
      label: 'AI Research Assistant',
      icon: Bot,
      exact: false,
    },
    {
      href: `/projects/${projectId}/report`,
      label: 'Report Generator',
      icon: FileText,
      exact: false,
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#111111] flex flex-col justify-between shrink-0 select-none min-h-[calc(100vh-3.5rem)]">
      <div>
        {/* Project Header Info */}
        <div className="p-4 border-b border-[#111111] bg-[#F7F7F2]">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-[11px] font-mono text-neutral-600 hover:text-black mb-2 transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>ALL PROJECTS</span>
          </Link>

          <h2 className="font-extrabold text-sm text-[#111111] leading-tight truncate" title={projectTitle}>
            {projectTitle}
          </h2>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="px-1.5 py-0.5 bg-[#FFE500] text-[#111111] text-[10px] font-bold border border-black uppercase tracking-wider">
              {targetJournal}
            </span>
            <span className="px-1.5 py-0.5 bg-white text-neutral-600 text-[10px] font-mono border border-neutral-300 truncate max-w-[120px]">
              {fieldOfStudy}
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="p-3 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 px-3 py-1">
            RESEARCH WORKSPACE
          </div>
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = link.exact
              ? pathname === link.href
              : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center justify-between px-3 py-2 text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? 'bg-[#111111] text-white shadow-[2px_2px_0px_#FFE500]'
                    : 'text-neutral-700 hover:bg-[#F7F7F2] hover:text-black'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[#FFE500]' : 'text-neutral-500'
                    }`}
                  />
                  <span>{link.label}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#FFE500]" />}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom info banner */}
      <div className="p-3 border-t border-[#111111] bg-[#F7F7F2]">
        <div className="p-2.5 bg-white border border-[#111111] shadow-[1px_1px_0px_#111111]">
          <div className="flex items-center gap-1 text-[10px] font-bold text-[#111111] uppercase tracking-wider">
            <Bookmark className="w-3 h-3 text-[#27C98A]" />
            <span>LOCAL INTEGRITY</span>
          </div>
          <p className="text-[10px] text-neutral-600 mt-1 leading-normal">
            All datasets & figures stored strictly on local filesystem. Zero cloud transmission.
          </p>
        </div>
      </div>
    </aside>
  );
}

