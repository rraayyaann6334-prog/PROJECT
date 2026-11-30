'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Database,
  BarChart3,
  Image as ImageIcon,
  BrainCircuit,
  Bot,
  FileText,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  Download,
} from 'lucide-react';

export default function ProjectOverviewPage() {
  const params = useParams();
  const id = params?.id as string;
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/projects/${id}`);
      const data = await res.json();
      if (!data.error) setProject(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="py-12 text-center font-mono text-xs text-neutral-500">
        Loading project metrics...
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Workspace Header */}
      <div className="bg-white border-2 border-[#111111] p-6 shadow-[3px_3px_0px_#111111]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 bg-[#FFE500] text-black font-extrabold text-[10px] border border-black uppercase tracking-wider">
                {project.targetJournal} COMPLIANT
              </span>
              <span className="text-neutral-400">•</span>
              <span className="text-xs font-mono text-neutral-600">
                {project.fieldOfStudy}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#111111] tracking-tight">
              {project.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/projects/${id}/datasets`}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-black font-bold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:bg-[#F7F7F2] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD DATASET</span>
            </Link>
            <Link
              href={`/projects/${id}/report?autoDownload=true`}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
              title="Download all figures, tables, statistical tests, and report in a single PDF"
            >
              <Download className="w-3.5 h-3.5 text-black" />
              <span>DOWNLOAD COMPLETE PDF</span>
            </Link>
            <Link
              href={`/projects/${id}/report`}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#111111] text-white font-bold text-xs border border-black shadow-[2px_2px_0px_#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            >
              <FileText className="w-3.5 h-3.5 text-[#FFE500]" />
              <span>REPORT STUDIO</span>
            </Link>
          </div>
        </div>

        {project.description && (
          <p className="text-xs text-neutral-700 leading-relaxed pt-4 max-w-3xl">
            {project.description}
          </p>
        )}
      </div>

      {/* KPI 4-Card Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href={`/projects/${id}/datasets`}
          className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-mono font-bold text-neutral-500">
            <span>DATASETS</span>
            <Database className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {project.datasets?.length || 0}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1 flex items-center gap-1">
            <span>View & Clean Tables</span>
            <ArrowRight className="w-3 h-3 text-[#111111]" />
          </div>
        </Link>

        <Link
          href={`/projects/${id}/analysis`}
          className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-mono font-bold text-neutral-500">
            <span>STATISTICAL TESTS</span>
            <BarChart3 className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {project.analyses?.length || 0}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1 flex items-center gap-1">
            <span>t-tests, ANOVA, OLS</span>
            <ArrowRight className="w-3 h-3 text-[#111111]" />
          </div>
        </Link>

        <Link
          href={`/projects/${id}/figures`}
          className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-mono font-bold text-neutral-500">
            <span>FIGURE STUDIO</span>
            <ImageIcon className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {project.figures?.length || 0}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1 flex items-center gap-1">
            <span>Vector SVG & 300 DPI</span>
            <ArrowRight className="w-3 h-3 text-[#111111]" />
          </div>
        </Link>

        <Link
          href={`/projects/${id}/ml`}
          className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-mono font-bold text-neutral-500">
            <span>ML LAB</span>
            <BrainCircuit className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {project.mlModels?.length || 0}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1 flex items-center gap-1">
            <span>CART, Forest, ROC-AUC</span>
            <ArrowRight className="w-3 h-3 text-[#111111]" />
          </div>
        </Link>
      </div>

      {/* Datasets & Statistical Findings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Datasets in Project */}
        <div className="bg-white border border-[#111111] p-5 shadow-[2px_2px_0px_#111111]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#111111]">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#111111] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#111111]" />
              <span>Project Datasets</span>
            </h3>
            <Link
              href={`/projects/${id}/datasets`}
              className="text-[11px] font-bold text-[#111111] hover:text-[#27C98A]"
            >
              EXPLORE ALL →
            </Link>
          </div>

          {project.datasets && project.datasets.length > 0 ? (
            <div className="space-y-3">
              {project.datasets.map((d: any) => (
                <div
                  key={d.id}
                  className="p-3 bg-[#F7F7F2] border border-neutral-300 flex items-center justify-between"
                >
                  <div>
                    <Link
                      href={`/projects/${id}/datasets/${d.id}`}
                      className="font-bold text-xs text-[#111111] hover:underline"
                    >
                      {d.name}
                    </Link>
                    <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                      {d.rowCount} rows • {d.columnCount} columns • {d.fileType.toUpperCase()}
                      {d.isCleaned && (
                        <span className="ml-2 px-1 bg-[#27C98A] text-black font-bold">CLEANED</span>
                      )}
                    </div>
                  </div>
                  <Link
                    href={`/projects/${id}/datasets/${d.id}`}
                    className="px-2.5 py-1 bg-white text-xs font-bold border border-black hover:bg-[#FFE500]"
                  >
                    INSPECT
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs font-mono text-neutral-500">
              No datasets uploaded yet. Upload a CSV or Excel file to begin.
            </div>
          )}
        </div>

        {/* Recent Statistical Tests */}
        <div className="bg-white border border-[#111111] p-5 shadow-[2px_2px_0px_#111111]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#111111]">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#111111] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#111111]" />
              <span>Statistical Findings</span>
            </h3>
            <Link
              href={`/projects/${id}/analysis`}
              className="text-[11px] font-bold text-[#111111] hover:text-[#27C98A]"
            >
              RUN ANALYSIS →
            </Link>
          </div>

          {project.analyses && project.analyses.length > 0 ? (
            <div className="space-y-3">
              {project.analyses.map((a: any) => {
                let results = {};
                try {
                  results = JSON.parse(a.results);
                } catch {}
                return (
                  <div key={a.id} className="p-3 bg-[#F7F7F2] border border-neutral-300 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#111111]">{a.title}</span>
                      <span className="text-[9px] font-mono uppercase bg-[#111111] text-white px-1.5 py-0.5">
                        {a.analysisType}
                      </span>
                    </div>
                    {a.interpretation && (
                      <p className="text-[11px] font-serif italic text-neutral-800 bg-white p-2 border border-neutral-200">
                        {a.interpretation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs font-mono text-neutral-500">
              No statistical tests executed yet. Run Welch&apos;s t-test or ANOVA.
            </div>
          )}
        </div>
      </div>

      {/* Figure Studio Preview */}
      <div className="bg-white border border-[#111111] p-5 shadow-[2px_2px_0px_#111111]">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#111111]">
          <div>
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#111111] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#111111]" />
              <span>Publication Figure Gallery</span>
            </h3>
            <p className="text-[11px] text-neutral-600 mt-0.5">
              Vector SVG and 300 DPI figures ready for direct submission to {project.targetJournal}.
            </p>
          </div>
          <Link
            href={`/projects/${id}/figures`}
            className="px-3 py-1.5 bg-[#FFE500] text-black font-bold text-xs border border-black shadow-[1px_1px_0px_#111111]"
          >
            + FIGURE STUDIO
          </Link>
        </div>

        {project.figures && project.figures.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {project.figures.map((fig: any) => (
              <div key={fig.id} className="p-3 bg-[#F7F7F2] border border-neutral-300 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500">
                  <span className="uppercase">{fig.chartType.replace('_', ' ')}</span>
                  <span className="font-bold text-black">{fig.journalPreset.toUpperCase()}</span>
                </div>
                <h4 className="font-bold text-xs text-[#111111] truncate">{fig.title}</h4>
                <div className="pt-2">
                  <Link
                    href={`/projects/${id}/figures`}
                    className="block text-center w-full py-1 bg-white text-xs font-bold border border-black hover:bg-[#111111] hover:text-white transition-colors"
                  >
                    OPEN IN STUDIO →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs font-mono text-neutral-500">
            No figures generated yet. Launch Figure Studio to compose scatter, box, or violin plots.
          </div>
        )}
      </div>
    </div>
  );
}

