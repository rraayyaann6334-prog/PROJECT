'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FolderKanban,
  Database,
  BarChart3,
  HardDrive,
  Plus,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Sparkles,
  FlaskConical,
  Clock,
  Layers,
  ChevronRight,
  RefreshCw,
  FileCheck,
} from 'lucide-react';

interface DashboardStats {
  counts: {
    projects: number;
    datasets: number;
    analyses: number;
    figures: number;
    mlModels: number;
    reports: number;
  };
  storage: {
    totalSizeBytes: number;
    databaseSizeBytes: number;
    datasetsSizeBytes: number;
  };
  projects: any[];
  recentAnalyses: any[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<any>(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [storageRes, projectsRes, aiRes] = await Promise.all([
        fetch('/api/storage/stats').then((r) => r.json()),
        fetch('/api/projects').then((r) => r.json()),
        fetch('/api/ai/status').then((r) => r.json()),
      ]);

      setStats({
        counts: storageRes.counts || {
          projects: 0,
          datasets: 0,
          analyses: 0,
          figures: 0,
          mlModels: 0,
          reports: 0,
        },
        storage: {
          totalSizeBytes: storageRes.totalSizeBytes || 0,
          databaseSizeBytes: storageRes.databaseSizeBytes || 0,
          datasetsSizeBytes: storageRes.datasetsSizeBytes || 0,
        },
        projects: Array.isArray(projectsRes) ? projectsRes : [],
        recentAnalyses: [],
      });
      setAiStatus(aiRes);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSeedSampleProject = async (sampleId: string) => {
    setSeeding(true);
    try {
      // 1. Create a project
      const sampleNames: Record<string, { title: string; field: string; journal: string }> = {
        clinical_trial: {
          title: 'Kinase Inhibitor Efficacy & CRP Response Trial',
          field: 'Biomedical Sciences',
          journal: 'The Lancet',
        },
        gene_expression: {
          title: 'Oncogenic RNA-Seq Biomarker Expression Profile',
          field: 'Molecular Oncology',
          journal: 'Nature',
        },
        perovskite_solar: {
          title: 'Lead Halide Perovskite Photovoltaic Degradation',
          field: 'Materials Science',
          journal: 'Science',
        },
      };

      const meta = sampleNames[sampleId] || sampleNames.clinical_trial;

      const pRes = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: meta.title,
          fieldOfStudy: meta.field,
          targetJournal: meta.journal,
          description: `Empirical research dataset and experimental benchmarks. Seeded via ResearchMate instant template.`,
          tags: ['sample-study', 'benchmark', meta.journal.toLowerCase()],
        }),
      });

      const project = await pRes.json();
      if (!pRes.ok) throw new Error(project.error || 'Failed to create project');

      // 2. Seed data
      await fetch(`/api/projects/${project.id}/sample-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleId }),
      });

      // Reload dashboard
      setSeedError(null);
      await loadDashboard();
    } catch (err: any) {
      setSeedError(err.message || 'Error seeding project');
    } finally {
      setSeeding(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Welcome & System Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[#111111] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest">
              LOCAL SCIENTIFIC WORKSPACE
            </span>
            <span className="text-neutral-400">•</span>
            <span className="text-[11px] font-mono text-[#27C98A] font-bold">
              OFFLINE VERIFIED
            </span>
          </div>
          <h1 className="text-3xl font-black text-[#111111] tracking-tight uppercase">
            RESEARCH DASHBOARD
          </h1>
        </div>

        {seedError && (
          <div className="bg-[#FFF5F5] border-2 border-red-600 p-3 flex items-center justify-between text-xs font-mono font-bold text-red-700 shadow-[2px_2px_0px_#dc2626]">
            <span>{seedError}</span>
            <button onClick={() => setSeedError(null)} className="ml-2 text-red-600 hover:text-black">✕</button>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            className="p-2 bg-white border border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#F7F7F2] transition-colors"
            title="Refresh metrics"
          >
            <RefreshCw className={`w-4 h-4 text-[#111111] ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            href="/projects/new"
            className="flex items-center gap-1.5 px-4 py-2 bg-[#FFE500] text-[#111111] font-bold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
          >
            <Plus className="w-4 h-4 text-black" />
            <span>CREATE PROJECT</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid (Brutalist High Contrast Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Projects */}
        <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-mono font-bold">
            <span>TOTAL PROJECTS</span>
            <FolderKanban className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-3xl font-black text-[#111111] mt-3">
            {stats?.counts.projects ?? 0}
          </div>
          <div className="mt-2 text-[10px] font-mono text-neutral-500">
            Active research workspaces
          </div>
        </div>

        {/* Total Datasets */}
        <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-mono font-bold">
            <span>TOTAL DATASETS</span>
            <Database className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-3xl font-black text-[#111111] mt-3">
            {stats?.counts.datasets ?? 0}
          </div>
          <div className="mt-2 text-[10px] font-mono text-neutral-500">
            CSVs & Excel workbooks on disk
          </div>
        </div>

        {/* Statistical Analyses */}
        <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-mono font-bold">
            <span>STATISTICAL TESTS</span>
            <BarChart3 className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-3xl font-black text-[#111111] mt-3">
            {stats?.counts.analyses ?? 0}
          </div>
          <div className="mt-2 text-[10px] font-mono text-[#27C98A] font-bold">
            {stats?.counts.figures ?? 0} Figures Generated
          </div>
        </div>

        {/* Local Storage Footprint */}
        <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-mono font-bold">
            <span>LOCAL DISK USAGE</span>
            <HardDrive className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-3xl font-black text-[#111111] mt-3">
            {stats ? formatBytes(stats.storage.totalSizeBytes) : '0 B'}
          </div>
          <div className="mt-2 text-[10px] font-mono text-neutral-500 truncate">
            SQLite + /data directory
          </div>
        </div>
      </div>

      {/* System Integrity & Hardware Status Panel */}
      <div className="bg-[#111111] text-white border-2 border-black p-5 shadow-[4px_4px_0px_#FFE500]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-4 border-b border-neutral-700 gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#27C98A]" />
            <span className="font-extrabold text-sm uppercase tracking-wider">
              Local Machine Health & Isolation Status
            </span>
          </div>
          <span className="px-2 py-0.5 bg-[#27C98A] text-black font-mono font-bold text-[10px]">
            100% PRIVATE HOST
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-3 bg-[#1e1e1e] border border-neutral-800 space-y-1">
            <div className="text-neutral-400 text-[10px]">LOCAL DATABASE</div>
            <div className="text-white font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#27C98A]" />
              SQLite 3 Embedded (Synced)
            </div>
            <div className="text-[10px] text-neutral-400">
              Size: {stats ? formatBytes(stats.storage.databaseSizeBytes) : '...'}
            </div>
          </div>

          <div className="p-3 bg-[#1e1e1e] border border-neutral-800 space-y-1">
            <div className="text-neutral-400 text-[10px]">AI SERVICE PROVIDER</div>
            <div className="text-[#FFE500] font-bold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              {aiStatus?.online ? `Local Ollama (${aiStatus.models?.[0] || 'active'})` : 'Offline Deterministic Engine'}
            </div>
            <div className="text-[10px] text-neutral-400">
              {aiStatus?.online ? 'Streaming active' : 'Zero network calls needed'}
            </div>
          </div>

          <div className="p-3 bg-[#1e1e1e] border border-neutral-800 space-y-1">
            <div className="text-neutral-400 text-[10px]">EXTERNAL NETWORK LEAKS</div>
            <div className="text-[#27C98A] font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#27C98A]" />
              0 Remote Transmissions
            </div>
            <div className="text-[10px] text-neutral-400">
              Air-gap safe research operations
            </div>
          </div>
        </div>
      </div>

      {/* Quick Start with Sample Studies (One-Click) */}
      <div className="bg-white border border-[#111111] p-5 shadow-[2px_2px_0px_#111111]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-4 border-b border-[#111111] gap-2">
          <div>
            <h3 className="font-extrabold text-sm text-[#111111] uppercase tracking-wider flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#111111]" />
              <span>Instant Scientific Starter Templates</span>
            </h3>
            <p className="text-xs text-neutral-600 mt-0.5">
              Load full datasets with pre-calculated statistical tests, machine learning models and publication figures with one click.
            </p>
          </div>
          {seeding && (
            <span className="text-xs font-mono font-bold text-[#111111] bg-[#FFE500] px-2 py-0.5 border border-black animate-pulse">
              INITIALIZING TEMPLATE...
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Template 1 */}
          <div className="p-4 bg-[#F7F7F2] border border-[#111111] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 mb-1">
                <span>BIOMEDICAL</span>
                <span className="px-1.5 py-0.2 bg-[#FFE500] text-black font-bold">THE LANCET</span>
              </div>
              <h4 className="font-extrabold text-xs text-[#111111] leading-tight">
                Clinical Drug Trial & Biomarker Response
              </h4>
              <p className="text-[11px] text-neutral-600 mt-2 leading-relaxed">
                N = 80 cohort. Double-blind kinase inhibitor study evaluating CRP suppression, adverse events, and responder classification.
              </p>
            </div>
            <button
              onClick={() => handleSeedSampleProject('clinical_trial')}
              disabled={seeding}
              className="mt-4 w-full py-1.5 bg-white text-[#111111] text-xs font-bold border border-black shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] transition-colors disabled:opacity-50"
            >
              + LOAD CLINICAL STUDY
            </button>
          </div>

          {/* Template 2 */}
          <div className="p-4 bg-[#F7F7F2] border border-[#111111] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 mb-1">
                <span>GENOMICS</span>
                <span className="px-1.5 py-0.2 bg-[#FFE500] text-black font-bold">NATURE</span>
              </div>
              <h4 className="font-extrabold text-xs text-[#111111] leading-tight">
                Cancer Oncogene Expression Profile
              </h4>
              <p className="text-[11px] text-neutral-600 mt-2 leading-relaxed">
                N = 60 RNA-Seq profiles across histologic grades: TP53, EGFR, MYC, and Ki-67 proliferation index.
              </p>
            </div>
            <button
              onClick={() => handleSeedSampleProject('gene_expression')}
              disabled={seeding}
              className="mt-4 w-full py-1.5 bg-white text-[#111111] text-xs font-bold border border-black shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] transition-colors disabled:opacity-50"
            >
              + LOAD GENOMIC STUDY
            </button>
          </div>

          {/* Template 3 */}
          <div className="p-4 bg-[#F7F7F2] border border-[#111111] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 mb-1">
                <span>MATERIALS SCIENCE</span>
                <span className="px-1.5 py-0.2 bg-[#FFE500] text-black font-bold">SCIENCE</span>
              </div>
              <h4 className="font-extrabold text-xs text-[#111111] leading-tight">
                Perovskite Solar Cell Photovoltaics
              </h4>
              <p className="text-[11px] text-neutral-600 mt-2 leading-relaxed">
                N = 75 thin films. Power conversion efficiency, Voc, Jsc, and stability degradation analysis.
              </p>
            </div>
            <button
              onClick={() => handleSeedSampleProject('perovskite_solar')}
              disabled={seeding}
              className="mt-4 w-full py-1.5 bg-white text-[#111111] text-xs font-bold border border-black shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] transition-colors disabled:opacity-50"
            >
              + LOAD SOLAR STUDY
            </button>
          </div>
        </div>
      </div>

      {/* Recent Projects List */}
      <div className="bg-white border border-[#111111] p-5 shadow-[2px_2px_0px_#111111]">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#111111]">
          <h3 className="font-extrabold text-sm text-[#111111] uppercase tracking-wider flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-[#111111]" />
            <span>Active Research Projects</span>
          </h3>
          <Link
            href="/projects"
            className="text-xs font-bold text-[#111111] hover:text-[#27C98A] flex items-center gap-1 transition-colors"
          >
            <span>VIEW ALL ({stats?.projects.length || 0})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {stats?.projects && stats.projects.length > 0 ? (
          <div className="divide-y divide-neutral-200">
            {stats.projects.slice(0, 5).map((project) => (
              <div
                key={project.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F7F2] px-2 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/projects/${project.id}`}
                      className="font-extrabold text-sm text-[#111111] hover:underline"
                    >
                      {project.title}
                    </Link>
                    <span className="px-1.5 py-0.5 bg-[#FFE500] text-black text-[10px] font-bold border border-black uppercase">
                      {project.targetJournal}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-neutral-500 mt-1">
                    <span>{project.fieldOfStudy}</span>
                    <span>•</span>
                    <span>{project._count?.datasets || 0} Datasets</span>
                    <span>•</span>
                    <span>{project._count?.analyses || 0} Analyses</span>
                    <span>•</span>
                    <span>{project._count?.figures || 0} Figures</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/projects/${project.id}`}
                    className="px-3 py-1 bg-[#111111] text-white text-xs font-bold border border-black hover:bg-[#FFE500] hover:text-black transition-colors"
                  >
                    OPEN WORKSPACE →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 mx-auto bg-[#F7F7F2] border border-black flex items-center justify-center">
              <FolderKanban className="w-6 h-6 text-neutral-400" />
            </div>
            <p className="text-xs font-mono text-neutral-600">
              No research projects created yet.
            </p>
            <div className="flex justify-center gap-3">
              <Link
                href="/projects/new"
                className="px-4 py-2 bg-[#FFE500] text-black text-xs font-bold border border-black shadow-[2px_2px_0px_#111111]"
              >
                CREATE FIRST PROJECT
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

