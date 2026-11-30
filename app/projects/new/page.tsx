'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Check, FlaskConical, Layers } from 'lucide-react';
import { JOURNAL_PRESETS } from '@/lib/journal-presets';

export default function CreateProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('Biomedical Sciences');
  const [targetJournal, setTargetJournal] = useState('nature');
  const [seedSample, setSeedSample] = useState<'none' | 'clinical_trial' | 'gene_expression' | 'perovskite_solar'>('clinical_trial');
  const [submitting, setSubmitting] = useState(false);

  const fields = [
    'Biomedical Sciences',
    'Molecular Oncology',
    'Neuroscience',
    'Materials Science',
    'Physics & Optics',
    'Chemical Engineering',
    'Machine Learning & AI',
    'Ecology & Climate',
    'Psychology & Social Sciences',
    'General Scientific Research',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a project title');
      return;
    }

    setSubmitting(true);
    try {
      const selectedPreset = JOURNAL_PRESETS[targetJournal] || JOURNAL_PRESETS.nature;

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          fieldOfStudy,
          targetJournal: selectedPreset.name,
          tags: [fieldOfStudy.toLowerCase(), selectedPreset.id],
        }),
      });

      const project = await res.json();
      if (!res.ok) throw new Error(project.error || 'Failed to create project');

      // Seed initial sample if selected
      if (seedSample !== 'none') {
        await fetch(`/api/projects/${project.id}/sample-data`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sampleId: seedSample }),
        });
      }

      router.push(`/projects/${project.id}`);
    } catch (err: any) {
      alert(err.message || 'Creation error');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-neutral-600 hover:text-black transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>BACK TO PROJECTS</span>
      </Link>

      <div className="border-b-2 border-[#111111] pb-4">
        <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
          NEW INVESTIGATION
        </div>
        <h1 className="text-3xl font-black text-[#111111] uppercase tracking-tight">
          INITIALIZE RESEARCH PROJECT
        </h1>
        <p className="text-xs text-neutral-600 font-mono mt-1">
          Sets up local SQLite records, file directories on your drive, and journal compliance rules.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Project Title */}
        <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
          <label className="block text-xs font-mono font-bold text-[#111111] uppercase tracking-wider">
            PROJECT TITLE *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Kinase Inhibitor Efficacy on Inflammatory Biomarkers..."
            className="w-full px-3 py-2 bg-[#F7F7F2] border border-[#111111] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-black"
          />

          <label className="block text-xs font-mono font-bold text-[#111111] uppercase tracking-wider pt-2">
            RESEARCH FIELD OF STUDY
          </label>
          <select
            value={fieldOfStudy}
            onChange={(e) => setFieldOfStudy(e.target.value)}
            className="w-full px-3 py-2 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-black"
          >
            {fields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <label className="block text-xs font-mono font-bold text-[#111111] uppercase tracking-wider pt-2">
            ABSTRACT / PROBLEM STATEMENT
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline research hypotheses, experimental cohort parameters, and target significance criteria..."
            className="w-full px-3 py-2 bg-[#F7F7F2] border border-[#111111] text-xs focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        {/* Target Journal Preset Selection */}
        <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-3">
          <label className="block text-xs font-mono font-bold text-[#111111] uppercase tracking-wider">
            TARGET PUBLICATION PRESET
          </label>
          <p className="text-xs text-neutral-600">
            Automatically applies exact column widths (89mm/183mm), typography standards, and line weight rules to all generated figures and reports.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
            {Object.values(JOURNAL_PRESETS).map((preset) => {
              const isSelected = targetJournal === preset.id;
              return (
                <div
                  key={preset.id}
                  onClick={() => setTargetJournal(preset.id)}
                  className={`p-3 border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#111111] text-white border-black shadow-[3px_3px_0px_#FFE500]'
                      : 'bg-[#F7F7F2] text-neutral-800 border-neutral-300 hover:border-black'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-extrabold text-xs">{preset.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#FFE500]" />}
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400">
                    {preset.singleColWidthMm} mm (Single) / {preset.doubleColWidthMm} mm
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-1 truncate">
                    {preset.publisher}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Instant Starter Dataset Pre-loading */}
        <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-3">
          <label className="block text-xs font-mono font-bold text-[#111111] uppercase tracking-wider flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#111111]" />
            <span>INITIALIZE WITH SCIENTIFIC DATASET</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`p-3 border flex items-start gap-2.5 cursor-pointer ${
                seedSample === 'clinical_trial'
                  ? 'bg-[#F7F7F2] border-black shadow-[2px_2px_0px_#111111]'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <input
                type="radio"
                name="seed"
                checked={seedSample === 'clinical_trial'}
                onChange={() => setSeedSample('clinical_trial')}
                className="mt-0.5"
              />
              <div>
                <div className="text-xs font-bold text-[#111111]">
                  Clinical Drug Efficacy (N = 80)
                </div>
                <div className="text-[10px] text-neutral-600 mt-0.5">
                  Pre-loads t-test, Box/Jitter figure, and Logistic Regression responder model.
                </div>
              </div>
            </label>

            <label
              className={`p-3 border flex items-start gap-2.5 cursor-pointer ${
                seedSample === 'gene_expression'
                  ? 'bg-[#F7F7F2] border-black shadow-[2px_2px_0px_#111111]'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <input
                type="radio"
                name="seed"
                checked={seedSample === 'gene_expression'}
                onChange={() => setSeedSample('gene_expression')}
                className="mt-0.5"
              />
              <div>
                <div className="text-xs font-bold text-[#111111]">
                  Cancer Gene Expression (N = 60)
                </div>
                <div className="text-[10px] text-neutral-600 mt-0.5">
                  RNA-seq TP53, EGFR, MYC oncogenes across tumor stages.
                </div>
              </div>
            </label>

            <label
              className={`p-3 border flex items-start gap-2.5 cursor-pointer ${
                seedSample === 'perovskite_solar'
                  ? 'bg-[#F7F7F2] border-black shadow-[2px_2px_0px_#111111]'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <input
                type="radio"
                name="seed"
                checked={seedSample === 'perovskite_solar'}
                onChange={() => setSeedSample('perovskite_solar')}
                className="mt-0.5"
              />
              <div>
                <div className="text-xs font-bold text-[#111111]">
                  Perovskite Solar Cells (N = 75)
                </div>
                <div className="text-[10px] text-neutral-600 mt-0.5">
                  Thin-film optoelectronics, bandgap vs efficiency analysis.
                </div>
              </div>
            </label>

            <label
              className={`p-3 border flex items-start gap-2.5 cursor-pointer ${
                seedSample === 'none'
                  ? 'bg-[#F7F7F2] border-black shadow-[2px_2px_0px_#111111]'
                  : 'bg-white border-neutral-200'
              }`}
            >
              <input
                type="radio"
                name="seed"
                checked={seedSample === 'none'}
                onChange={() => setSeedSample('none')}
                className="mt-0.5"
              />
              <div>
                <div className="text-xs font-bold text-[#111111]">
                  Empty Project (Upload Own CSV/Excel)
                </div>
                <div className="text-[10px] text-neutral-600 mt-0.5">
                  Start with a clean slate to upload your own laboratory data.
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/projects"
            className="px-4 py-2 bg-white text-[#111111] text-xs font-bold border border-black"
          >
            CANCEL
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-[#FFE500] text-[#111111] text-xs font-black border-2 border-black shadow-[3px_3px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
          >
            {submitting ? 'INITIALIZING PROJECT...' : 'INITIALIZE PROJECT →'}
          </button>
        </div>
      </form>
    </div>
  );
}

