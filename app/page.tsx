'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ShieldCheck,
  Cpu,
  BarChart3,
  HardDrive,
  FileText,
  Sparkles,
  Layers,
  FlaskConical,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FFE500] text-[#111111] flex flex-col font-sans selection:bg-[#111111] selection:text-[#FFE500]">
      {/* Top Banner */}
      <header className="border-b-2 border-[#111111] bg-[#111111] text-white py-2 px-4 sm:px-8 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[#27C98A] font-bold">
            <span className="w-2 h-2 rounded-full bg-[#27C98A] animate-pulse" />
            LOCAL HARDWARE RUNTIME
          </span>
          <span className="text-neutral-500 hidden sm:inline">|</span>
          <span className="text-neutral-300 hidden sm:inline">NO CLOUD TRANSMISSION</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-neutral-400">RESEARCH PLATFORM V1.0</span>
          <Link
            href="/dashboard"
            className="px-2.5 py-0.5 bg-[#FFE500] text-[#111111] font-bold text-[11px] border border-black shadow-[1px_1px_0px_#FFFFFF]"
          >
            ENTER WORKSPACE →
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-8 py-12 md:py-20 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Main Hero Copy */}
          <div className="lg:col-span-8 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#111111] text-[#FFE500] text-xs font-mono font-bold border border-black shadow-[3px_3px_0px_#FFFFFF]">
              <FlaskConical className="w-3.5 h-3.5 text-[#27C98A]" />
              <span>OFFLINE-FIRST SCIENTIFIC INTELLIGENCE</span>
            </div>

            <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[0.95] text-[#111111] uppercase">
              RESEARCH<span className="underline decoration-4 underline-offset-4">MATE</span>
            </h1>

            <p className="text-lg sm:text-xl font-medium text-[#111111] max-w-2xl leading-relaxed">
              Local AI-powered scientific figure generation, rigorous statistical analysis, machine-learning benchmarks, and publication-ready reporting. <strong className="font-bold">100% on your personal machine. Zero cloud storage. Zero external data leaks.</strong>
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-6 py-3.5 bg-[#111111] text-white text-sm font-black border-2 border-[#111111] shadow-[4px_4px_0px_#FFFFFF] hover:bg-[#222222] hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all"
              >
                <span>OPEN DASHBOARD</span>
                <ArrowRight className="w-4 h-4 text-[#FFE500]" />
              </Link>
              <Link
                href="/projects/new"
                className="flex items-center gap-2 px-6 py-3.5 bg-white text-[#111111] text-sm font-black border-2 border-[#111111] shadow-[4px_4px_0px_#111111] hover:bg-[#F7F7F2] hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all"
              >
                <span>NEW RESEARCH PROJECT</span>
              </Link>
            </div>

            {/* Hardware badge list */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-6 border-t-2 border-[#111111]">
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <CheckCircle2 className="w-4 h-4 text-[#111111]" />
                <span>SQLite Embedded DB</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <CheckCircle2 className="w-4 h-4 text-[#111111]" />
                <span>Nature/Science Presets</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <CheckCircle2 className="w-4 h-4 text-[#111111]" />
                <span>Local Ollama + Heuristics</span>
              </div>
            </div>
          </div>

          {/* Right Hero Brutalist Specs Card */}
          <div className="lg:col-span-4 bg-[#111111] text-white border-2 border-black p-6 shadow-[6px_6px_0px_#FFFFFF] space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-700 pb-3">
              <span className="text-xs font-mono text-[#FFE500] font-bold">SYSTEM INTEGRITY</span>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-[#27C98A] text-black font-bold">
                STANDALONE
              </span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                <span className="text-neutral-400">Database</span>
                <span className="text-white font-bold">Local SQLite + Prisma</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                <span className="text-neutral-400">File Storage</span>
                <span className="text-white font-bold">Local PC Filesystem</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                <span className="text-neutral-400">Cloud Transmission</span>
                <span className="text-[#27C98A] font-bold">0.00 KB (Zero)</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-1.5">
                <span className="text-neutral-400">Vector Rendering</span>
                <span className="text-white font-bold">SVG + 300/600 DPI</span>
              </div>
              <div className="flex justify-between pb-1.5">
                <span className="text-neutral-400">Host Address</span>
                <span className="text-[#FFE500] font-bold">http://localhost:3000</span>
              </div>
            </div>

            <div className="pt-2">
              <div className="p-3 bg-[#1e1e1e] border border-neutral-700 text-[11px] leading-relaxed text-neutral-300">
                &ldquo;Designed strictly for researchers requiring sovereign compute and zero third-party cloud data transmission.&rdquo;
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Architectural Pillars Grid */}
      <section className="bg-white border-t-2 border-[#111111] py-12 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-black uppercase text-[#111111] tracking-tight">
              Four Core Research Pillars
            </h2>
            <p className="text-sm font-mono text-neutral-600 mt-1">
              End-to-end scientific methodology from raw tabular ingest to high-impact journal figures.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Pillar 1 */}
            <div className="bg-[#F7F7F2] border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] space-y-3">
              <div className="w-10 h-10 bg-[#FFE500] border border-black flex items-center justify-center font-bold">
                01
              </div>
              <h3 className="font-extrabold text-base text-[#111111] uppercase">
                Tabular Processing & Cleaning
              </h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Automatic column type inference (numerical, categorical, binary, date), missing value imputation, IQR outlier detection, and data quality scoring.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="bg-[#F7F7F2] border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] space-y-3">
              <div className="w-10 h-10 bg-[#FFE500] border border-black flex items-center justify-center font-bold">
                02
              </div>
              <h3 className="font-extrabold text-base text-[#111111] uppercase">
                Statistical Testing Suite
              </h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Welch’s t-test, Paired t-test, One-way ANOVA with Tukey HSD, Mann-Whitney U, Pearson/Spearman correlation, and OLS regression with formal APA statements.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="bg-[#F7F7F2] border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] space-y-3">
              <div className="w-10 h-10 bg-[#FFE500] border border-black flex items-center justify-center font-bold">
                03
              </div>
              <h3 className="font-extrabold text-base text-[#111111] uppercase">
                Publication Figure Studio
              </h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Nature, Science, Cell, and IEEE compliant single/double column vector charts with error bars, p-value brackets, Viridis/Cividis palettes, and 300 DPI exports.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="bg-[#F7F7F2] border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] space-y-3">
              <div className="w-10 h-10 bg-[#FFE500] border border-black flex items-center justify-center font-bold">
                04
              </div>
              <h3 className="font-extrabold text-base text-[#111111] uppercase">
                Machine Learning & AI Lab
              </h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Train Decision Trees, Random Forests, and Logistic Regression with Confusion Matrices, ROC-AUC curves, Feature Importance, and local AI reasoning.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-[#111111] bg-[#111111] text-neutral-400 py-6 px-4 sm:px-8 text-xs font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white">RESEARCHMATE</span>
            <span>•</span>
            <span>Local Computational Research Architecture</span>
          </div>
          <div>
            <span>Localhost Execution Only • MIT License Compatible</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
