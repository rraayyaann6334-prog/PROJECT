'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Image as ImageIcon,
  Sparkles,
  Sliders,
  Download,
  Save,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Layers,
  Palette,
  AlertTriangle,
  HelpCircle,
  Database,
  Check,
  FileText,
} from 'lucide-react';
import FigureRenderer, { FigureConfig } from '@/components/figures/FigureRenderer';
import FigureExporter from '@/components/figures/FigureExporter';
import { JOURNAL_PRESETS, COLOR_PALETTES } from '@/lib/journal-presets';
import { ColumnMetadata } from '@/lib/data-processor';
import {
  profileDataset,
  recommendFigures,
  validateFigureSupport,
  DatasetProfile,
  FigureRecommendation,
} from '@/lib/dataset-profiler';

export default function FigureStudioPage() {
  const params = useParams();
  const projectId = params?.id as string;
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [columns, setColumns] = useState<ColumnMetadata[]>([]);
  const [datasetRows, setDatasetRows] = useState<any[]>([]);
  const [savedFigures, setSavedFigures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Dataset profiling and intelligent recommendations
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [recommendations, setRecommendations] = useState<FigureRecommendation[]>([]);
  const [activeRecId, setActiveRecId] = useState<string | null>(null);

  // Figure state
  const [chartType, setChartType] = useState('box_jitter');
  const [journalPreset, setJournalPreset] = useState('nature');
  const [colorPalette, setColorPalette] = useState('viridis');
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [hueCol, setHueCol] = useState('');

  // Figure Config
  const [figTitle, setFigTitle] = useState('');
  const [xLabel, setXLabel] = useState('');
  const [yLabel, setYLabel] = useState('');
  const [unitX, setUnitX] = useState('');
  const [unitY, setUnitY] = useState('');
  const [showBracket, setShowBracket] = useState(false);
  const [pText, setPText] = useState('');
  const [layoutMode, setLayoutMode] = useState<'single' | 'plate_1x2' | 'plate_2x2'>('single');

  // Load project datasets & saved figures
  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/datasets?projectId=${projectId}`).then((r) => r.json()),
      fetch(`/api/figures?projectId=${projectId}`).then((r) => r.json()),
    ])
      .then(async ([datasetsData, figuresData]) => {
        if (Array.isArray(figuresData)) {
          setSavedFigures(figuresData);
        }
        if (Array.isArray(datasetsData) && datasetsData.length > 0) {
          setDatasets(datasetsData);
          const activeDs = datasetsData[0];
          setSelectedDatasetId(activeDs.id);
          await loadAndProfileDataset(activeDs.id, datasetsData);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [projectId]);

  // Load raw rows and trigger dataset profiling & recommendation engine
  const loadAndProfileDataset = async (dsId: string, currentDatasets = datasets) => {
    const ds = currentDatasets.find((d) => d.id === dsId);
    let cols: ColumnMetadata[] = [];
    if (ds) {
      try {
        cols = JSON.parse(ds.columnsMetadata || '[]');
        setColumns(cols);
      } catch {}
    }

    try {
      const res = await fetch(`/api/datasets/${dsId}/data?all=true`);
      const data = await res.json();
      const rows = data.rows || [];
      setDatasetRows(rows);

      if (cols.length > 0) {
        const prof = profileDataset(cols, rows, ds?.rowCount || rows.length);
        setProfile(prof);
        const recs = recommendFigures(prof, rows);
        setRecommendations(recs);

        // Automatically apply the #1 ranked recommendation for this specific dataset
        if (recs.length > 0) {
          applyRecommendation(recs[0]);
        }
      }
    } catch (err) {
      console.error('Error profiling dataset:', err);
    }
  };

  const applyRecommendation = (rec: FigureRecommendation) => {
    setActiveRecId(rec.id);
    setChartType(rec.chartType);
    setFigTitle(rec.title);
    setXCol(rec.columnMappings.x || '');
    setYCol(rec.columnMappings.y || '');
    setHueCol(rec.columnMappings.hue || '');
    setXLabel(rec.figureConfig.xLabel || (rec.columnMappings.x ? rec.columnMappings.x.replace(/_/g, ' ') : ''));
    setYLabel(rec.figureConfig.yLabel || (rec.columnMappings.y ? rec.columnMappings.y.replace(/_/g, ' ') : ''));
    setUnitX(rec.figureConfig.unitX || '');
    setUnitY(rec.figureConfig.unitY || '');
    setShowBracket(!!rec.figureConfig.showBracket);
    setPText(rec.figureConfig.pText || '');
  };

  const handleDatasetChange = async (dsId: string) => {
    setSelectedDatasetId(dsId);
    setLoading(true);
    await loadAndProfileDataset(dsId, datasets);
    setLoading(false);
  };

  const handleChartTypeChange = (newType: string) => {
    setChartType(newType);
    setActiveRecId(null);
    const numCols = columns.filter((c) => c.type === 'numerical');
    const catCols = columns.filter((c) => c.type === 'categorical' || c.type === 'binary');

    if (newType === 'scatter_regression' || newType === 'line_graph') {
      if (numCols.length >= 2) {
        setXCol(numCols[0].name);
        setYCol(numCols[1].name);
        setXLabel(numCols[0].name.replace(/_/g, ' '));
        setYLabel(numCols[1].name.replace(/_/g, ' '));
      }
    } else if (newType === 'volcano') {
      const fc = numCols.find((c) => c.name.toLowerCase().includes('fc') || c.name.toLowerCase().includes('fold')) || numCols[0];
      const p = numCols.find((c) => c.name.toLowerCase().includes('p_val') || c.name.toLowerCase().includes('pvalue') || c.name.toLowerCase().includes('pval')) || numCols[1];
      if (fc && p) {
        setXCol(fc.name);
        setYCol(p.name);
        setXLabel('Log2 Fold Change');
        setYLabel('-log10(p-value)');
      }
    } else if (newType === 'box_jitter' || newType === 'grouped_bar_error' || newType === 'bar' || newType === 'violin') {
      if (catCols.length > 0) {
        setXCol(catCols[0].name);
        setXLabel(catCols[0].name.replace(/_/g, ' '));
      }
      if (numCols.length > 0) {
        setYCol(numCols[0].name);
        setYLabel(numCols[0].name.replace(/_/g, ' '));
      }
    } else if (newType === 'kaplan_meier') {
      const timeCol = numCols.find((c) => c.name.toLowerCase().includes('time') || c.name.toLowerCase().includes('month') || c.name.toLowerCase().includes('day')) || numCols[0];
      const eventCol = catCols.find((c) => c.name.toLowerCase().includes('status') || c.name.toLowerCase().includes('event') || c.name.toLowerCase().includes('vital')) || numCols[1] || catCols[0];
      if (timeCol) setXCol(timeCol.name);
      if (eventCol) setYCol(eventCol.name);
      setXLabel('Time (Months)');
      setYLabel('Overall Survival Probability S(t)');
    } else if (newType === 'pca_plot' || newType === 'heatmap_corr' || newType === 'heatmap') {
      if (numCols.length >= 2) {
        setXCol(numCols[0].name);
        setYCol(numCols[1].name);
      }
    }
  };

  const handleSaveFigure = async () => {
    setSaving(true);
    setSaveNotice(null);
    setSaveError(null);
    try {
      const res = await fetch('/api/figures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          datasetId: selectedDatasetId,
          title: figTitle || 'Figure Specification',
          chartType,
          journalPreset,
          colorPalette,
          columnMappings: { x: xCol, y: yCol, hue: hueCol },
          figureConfig: {
            title: figTitle,
            xLabel,
            yLabel,
            unitX,
            unitY,
            showBracket,
            pText,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save figure');
      setSavedFigures((prev) => [data, ...prev]);
      setSaveNotice(`Figure successfully saved and auto-synchronized with Publication Report as Figure ${savedFigures.length + 1}!`);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save figure');
    } finally {
      setSaving(false);
    }
  };

  // Check validation status for currently selected chart type
  const validation = profile
    ? validateFigureSupport(chartType, profile, { x: xCol, y: yCol, hue: hueCol })
    : { supported: true };

  const figureConfig: FigureConfig = {
    title: figTitle,
    xLabel,
    yLabel,
    unitX,
    unitY,
    width: 620,
    height: 420,
    pBracket: showBracket && pText
      ? {
          group1Idx: 0,
          group2Idx: 1,
          pValueText: pText,
          yPos: 15,
        }
      : undefined,
  };

  const activeDatasetObj = datasets.find((d) => d.id === selectedDatasetId);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
            VECTOR PUBLICATION GRAPHICS
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight">
            RESEARCH FIGURE STUDIO
          </h1>
          <p className="text-xs text-neutral-600 font-mono mt-1">
            Nature Portfolio, Science, Cell & Lancet compliant figures. Real dataset-driven geometry.
          </p>
        </div>

        {/* Exporter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/projects/${projectId}/report?autoDownload=true`}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            title="Download all figures, report, and outputs in a single combined PDF"
          >
            <Download className="w-3.5 h-3.5 text-black" />
            <span>DOWNLOAD ALL (1 PDF)</span>
          </Link>
          <FigureExporter svgRef={svgRef} figureTitle={figTitle || 'figure'} />
          <button
            onClick={handleSaveFigure}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white font-bold text-xs border border-black shadow-[2px_2px_0px_#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'SAVING...' : 'SAVE FIGURE'}</span>
          </button>
        </div>
      </div>

      {/* Save Success / Error Notice Banner */}
      {saveNotice && (
        <div className="bg-[#EBFBF4] border-2 border-[#27C98A] p-3 flex items-center justify-between shadow-[2px_2px_0px_#27C98A]">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900">
            <CheckCircle2 className="w-4 h-4 text-[#27C98A]" />
            <span>{saveNotice}</span>
          </div>
          <button
            onClick={() => setSaveNotice(null)}
            className="text-[10px] font-mono font-bold text-neutral-600 hover:text-black uppercase px-2 py-0.5 border border-neutral-300 bg-white"
          >
            Dismiss
          </button>
        </div>
      )}
      {saveError && (
        <div className="bg-[#FFF5F5] border-2 border-red-600 p-3 flex items-center justify-between shadow-[2px_2px_0px_#dc2626]">
          <div className="flex items-center gap-2 text-xs font-bold text-red-950">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>{saveError}</span>
          </div>
          <button
            onClick={() => setSaveError(null)}
            className="text-[10px] font-mono font-bold text-red-700 hover:text-black uppercase px-2 py-0.5 border border-red-300 bg-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Dataset Intelligence & Domain Profiling Banner */}
      {profile && (
        <div className="bg-[#F7F7F2] border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111] space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-[#FFE500] text-black font-mono font-black text-[11px] uppercase tracking-wider border border-black shadow-[1px_1px_0px_#111111]">
                DATASET DOMAIN INTELLIGENCE
              </span>
              <span className="font-bold text-sm text-[#111111]">
                {profile.domain}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
              <span className="px-2 py-0.5 bg-white border border-neutral-300 font-bold text-neutral-800">
                {profile.dimensions.rows} ROWS × {profile.dimensions.cols} COLS
              </span>
              <span className="px-2 py-0.5 bg-white border border-neutral-300 font-bold text-neutral-800">
                {profile.numericalCols.length} NUMERICAL
              </span>
              <span className="px-2 py-0.5 bg-white border border-neutral-300 font-bold text-neutral-800">
                {profile.categoricalCols.length + profile.binaryCols.length} CATEGORICAL
              </span>
              {profile.targetCol && (
                <span className="px-2 py-0.5 bg-[#27C98A]/20 border border-[#27C98A] font-bold text-neutral-900">
                  TARGET: {profile.targetCol}
                </span>
              )}
            </div>
          </div>
          <p className="text-xs text-neutral-600 font-mono">
            {profile.domainSummary} Figure recommendations are customized for this scientific architecture.
          </p>
        </div>
      )}

      {/* Dynamic Figure Recommendations Chips */}
      {recommendations.length > 0 && (
        <div className="bg-white border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111] space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono font-bold text-neutral-600 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FFE500] fill-[#FFE500]" />
              <span>RECOMMENDED SCIENTIFIC FIGURES FOR ACTIVE DATASET ({recommendations.length})</span>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
              Click any recommendation to auto-apply variables & design presets
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {recommendations.map((rec) => {
              const isActive = activeRecId === rec.id || (chartType === rec.chartType && figTitle === rec.title);
              return (
                <button
                  key={rec.id}
                  onClick={() => applyRecommendation(rec)}
                  className={`text-left p-3 border transition-all flex flex-col justify-between ${
                    isActive
                      ? 'bg-[#FFE500]/20 border-black shadow-[2px_2px_0px_#111111] font-bold'
                      : 'bg-[#F7F7F2] border-neutral-300 hover:border-black hover:bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[9px] font-mono uppercase mb-1">
                      <span className="px-1.5 py-0.2 bg-white border border-neutral-300 font-bold text-neutral-600">
                        {rec.domainCategory}
                      </span>
                      {isActive && (
                        <span className="text-[#111111] font-bold flex items-center gap-0.5">
                          <Check className="w-3 h-3 text-[#27C98A]" /> ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-neutral-900 leading-snug line-clamp-2">
                      {rec.title}
                    </div>
                    <p className="text-[10px] font-mono text-neutral-500 mt-1 line-clamp-2">
                      {rec.rationale}
                    </p>
                  </div>
                  <div className="mt-2 pt-1 border-t border-neutral-200/60 flex items-center justify-between text-[9px] font-mono text-neutral-600">
                    <span>{rec.chartType.replace(/_/g, ' ')}</span>
                    <span className="text-neutral-400">Apply →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Studio Workspace: Left Controls / Right Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Figure Configuration */}
        <div className="lg:col-span-5 bg-white border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-[#111111]">
            <h3 className="font-black text-sm uppercase tracking-wider text-[#111111] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#111111]" />
              <span>FIGURE PARAMETERS</span>
            </h3>
            <span className="text-[10px] font-mono text-neutral-500">
              {columns.length} columns available
            </span>
          </div>

          {/* Dataset Selector */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-neutral-600" />
              <span>ACTIVE DATASET SOURCE:</span>
            </label>
            <select
              value={selectedDatasetId}
              onChange={(e) => handleDatasetChange(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.rowCount} rows × {d.columnCount} cols)
                </option>
              ))}
            </select>
          </div>

          {/* Chart Type Selection */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              CHART TOPOLOGY:
            </label>
            <select
              value={chartType}
              onChange={(e) => handleChartTypeChange(e.target.value)}
              className="w-full px-2.5 py-2 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
            >
              <optgroup label="Comparative & Distribution Plots">
                <option value="box_jitter">Box Plot with Individual Data Jitter</option>
                <option value="grouped_bar_error">Grouped Bar Chart with Error Bars (SEM)</option>
                <option value="bar">Bar Chart with Error Bars (SEM)</option>
                <option value="violin">Violin Plot (KDE Envelope + Quartile Box)</option>
                <option value="histogram_kde">Distribution Histogram + Smooth KDE Curve</option>
              </optgroup>
              <optgroup label="Regression & Continuous Plots">
                <option value="scatter_regression">Scatter Plot + OLS Linear Fit Line</option>
                <option value="line_graph">Line Graph with Trajectory Points</option>
              </optgroup>
              <optgroup label="Machine Learning & Diagnostics">
                <option value="roc_curve">ROC Curve (TPR vs FPR with AUC Area)</option>
                <option value="confusion_matrix">Confusion Matrix Heatmap (Counts & %)</option>
                <option value="pca_plot">PCA 2D Projection (PC1 vs PC2)</option>
              </optgroup>
              <optgroup label="Genomics & Specialized">
                <option value="heatmap_corr">Correlation Matrix Heatmap</option>
                <option value="heatmap">2D Numerical Matrix Heatmap</option>
                <option value="volcano">Volcano Plot (Fold Change vs -log10 p)</option>
                <option value="kaplan_meier">Kaplan–Meier Survival Curve (Step & Censored)</option>
                <option value="forest_plot">Meta-Analysis Forest Plot (95% CI Whiskers)</option>
              </optgroup>
            </select>
          </div>

          {/* Mathematical Validation Notice */}
          <div className="pt-1">
            {validation.supported ? (
              <div className="px-2.5 py-1.5 bg-[#EBFBF4] border border-[#27C98A] text-[10px] font-mono font-bold text-neutral-900 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#27C98A] shrink-0" />
                <span>Validated against active dataset variables. Ready for publication export.</span>
              </div>
            ) : (
              <div className="px-2.5 py-1.5 bg-[#FFF5F5] border border-red-500 text-[10px] font-mono font-bold text-red-950 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                <span>{validation.reason}</span>
              </div>
            )}
          </div>

          {/* Journal Preset Selection */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              TARGET JOURNAL SPECIFICATION:
            </label>
            <select
              value={journalPreset}
              onChange={(e) => setJournalPreset(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
            >
              {Object.values(JOURNAL_PRESETS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.singleColWidthMm} mm single column)
                </option>
              ))}
            </select>
          </div>

          {/* Color Palette */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              SCIENTIFIC COLOR PALETTE:
            </label>
            <select
              value={colorPalette}
              onChange={(e) => setColorPalette(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
            >
              {Object.values(COLOR_PALETTES).map((pal) => (
                <option key={pal.id} value={pal.id}>
                  {pal.name} ({pal.type})
                </option>
              ))}
            </select>
          </div>

          {/* Axis Mapping */}
          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-neutral-200">
            <div>
              <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-1">
                X-AXIS COLUMN:
              </label>
              <select
                value={xCol}
                onChange={(e) => {
                  setXCol(e.target.value);
                  setXLabel(e.target.value.replace(/_/g, ' '));
                }}
                className="w-full px-2 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none"
              >
                <option value="">-- None / Default --</option>
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-1">
                Y-AXIS COLUMN:
              </label>
              <select
                value={yCol}
                onChange={(e) => {
                  setYCol(e.target.value);
                  setYLabel(e.target.value.replace(/_/g, ' '));
                }}
                className="w-full px-2 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none"
              >
                <option value="">-- None / Default --</option>
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Hue / Grouping Column */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-1">
              HUE / SUBGROUP COLUMN (OPTIONAL):
            </label>
            <select
              value={hueCol}
              onChange={(e) => setHueCol(e.target.value)}
              className="w-full px-2 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none"
            >
              <option value="">-- No Subgrouping --</option>
              {columns
                .filter((c) => c.type === 'categorical' || c.type === 'binary')
                .map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
            </select>
          </div>

          {/* Label Inputs */}
          <div className="space-y-2 pt-2 border-t border-neutral-200">
            <div>
              <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-0.5">
                FIGURE CAPTION / TITLE:
              </label>
              <input
                type="text"
                value={figTitle}
                onChange={(e) => setFigTitle(e.target.value)}
                placeholder="Scientific Figure Title"
                className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-medium focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-0.5">
                  X LABEL:
                </label>
                <input
                  type="text"
                  value={xLabel}
                  onChange={(e) => setXLabel(e.target.value)}
                  placeholder="X Axis"
                  className="w-full px-2 py-1 bg-[#F7F7F2] border border-neutral-300 text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-0.5">
                  X UNITS:
                </label>
                <input
                  type="text"
                  value={unitX}
                  onChange={(e) => setUnitX(e.target.value)}
                  placeholder="e.g. μm, mm, s"
                  className="w-full px-2 py-1 bg-[#F7F7F2] border border-neutral-300 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-0.5">
                  Y LABEL:
                </label>
                <input
                  type="text"
                  value={yLabel}
                  onChange={(e) => setYLabel(e.target.value)}
                  placeholder="Y Axis"
                  className="w-full px-2 py-1 bg-[#F7F7F2] border border-neutral-300 text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold text-neutral-600 mb-0.5">
                  Y UNITS:
                </label>
                <input
                  type="text"
                  value={unitY}
                  onChange={(e) => setUnitY(e.target.value)}
                  placeholder="e.g. mg/L, %, a.u."
                  className="w-full px-2 py-1 bg-[#F7F7F2] border border-neutral-300 text-xs focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Significance Brackets */}
          <div className="pt-2 border-t border-neutral-200 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-mono">
              <input
                type="checkbox"
                checked={showBracket}
                onChange={(e) => setShowBracket(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="font-bold text-[#111111]">
                Draw Nature-style significance bracket (* p &lt; 0.05)
              </span>
            </label>
            {showBracket && (
              <input
                type="text"
                value={pText}
                onChange={(e) => setPText(e.target.value)}
                placeholder="*** p < 0.001"
                className="w-full px-2.5 py-1 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none"
              />
            )}
          </div>
        </div>

        {/* Right Column: Figure Canvas Preview */}
        <div className="lg:col-span-7 space-y-6">
          {/* Multi-Panel Layout Mode Switcher */}
          <div className="flex items-center justify-between bg-white border border-[#111111] p-2.5">
            <span className="text-[11px] font-mono font-bold text-neutral-600">
              PANEL COMPOSITION:
            </span>
            <div className="flex gap-1.5 font-mono text-xs">
              {(
                [
                  { id: 'single', label: 'Single Panel' },
                  { id: 'plate_1x2', label: '1x2 Plate (A | B)' },
                  { id: 'plate_2x2', label: '2x2 Plate (A B / C D)' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => setLayoutMode(mode.id)}
                  className={`px-2.5 py-1 text-xs font-bold border transition-colors ${
                    layoutMode === mode.id
                      ? 'bg-[#111111] text-[#FFE500] border-black'
                      : 'bg-[#F7F7F2] text-neutral-700 border-neutral-300 hover:border-black'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* SVG Canvas Box */}
          <div className="bg-white border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] flex flex-col items-center justify-center min-h-[460px]">
            {loading ? (
              <div className="py-24 text-center font-mono text-xs text-neutral-500 space-y-2">
                <div className="animate-spin w-5 h-5 border-2 border-black border-t-transparent rounded-full mx-auto" />
                <div>Profiling dataset and rendering scientific geometry...</div>
              </div>
            ) : datasetRows.length > 0 ? (
              layoutMode === 'single' ? (
                <FigureRenderer
                  chartType={chartType}
                  data={datasetRows}
                  columnMappings={{ x: xCol, y: yCol, hue: hueCol }}
                  journalPreset={journalPreset}
                  colorPalette={colorPalette}
                  config={figureConfig}
                  svgRef={svgRef}
                />
              ) : layoutMode === 'plate_1x2' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                  <div className="relative border border-neutral-300 p-2">
                    <span className="absolute top-1 left-2 font-black text-sm z-10">a</span>
                    <FigureRenderer
                      chartType={chartType}
                      data={datasetRows}
                      columnMappings={{ x: xCol, y: yCol, hue: hueCol }}
                      journalPreset={journalPreset}
                      colorPalette={colorPalette}
                      config={{ ...figureConfig, width: 340, height: 280 }}
                    />
                  </div>
                  <div className="relative border border-neutral-300 p-2">
                    <span className="absolute top-1 left-2 font-black text-sm z-10">b</span>
                    <FigureRenderer
                      chartType={chartType === 'scatter_regression' ? 'box_jitter' : 'scatter_regression'}
                      data={datasetRows}
                      columnMappings={{ x: xCol, y: yCol, hue: hueCol }}
                      journalPreset={journalPreset}
                      colorPalette={colorPalette}
                      config={{ ...figureConfig, width: 340, height: 280, title: 'Panel B' }}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 w-full">
                  {['a', 'b', 'c', 'd'].map((letter, idx) => (
                    <div key={letter} className="relative border border-neutral-300 p-1.5">
                      <span className="absolute top-1 left-2 font-black text-sm z-10">{letter}</span>
                      <FigureRenderer
                        chartType={
                          idx === 0
                            ? chartType
                            : idx === 1
                            ? 'grouped_bar_error'
                            : idx === 2
                            ? 'histogram_kde'
                            : 'heatmap_corr'
                        }
                        data={datasetRows}
                        columnMappings={{ x: xCol, y: yCol, hue: hueCol }}
                        journalPreset={journalPreset}
                        colorPalette={colorPalette}
                        config={{ ...figureConfig, width: 280, height: 220, title: `Panel ${letter.toUpperCase()}` }}
                      />
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="py-24 text-center font-mono text-xs text-neutral-500">
                No observations found in dataset.
              </div>
            )}
          </div>

          {/* Figure Gallery of Saved Figures with Auto-Sync indicator */}
          {savedFigures.length > 0 && (
            <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <div className="text-xs font-bold uppercase tracking-wider text-[#111111] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#111111]" />
                  <span>SAVED PROJECT FIGURES ({savedFigures.length})</span>
                  <span className="ml-2 px-1.5 py-0.5 bg-[#27C98A]/20 text-[#27C98A] text-[9px] font-mono font-bold uppercase">
                    ✓ SYNCHRONIZED WITH PUBLICATION REPORT
                  </span>
                </div>
                <Link
                  href={`/projects/${projectId}/report?autoDownload=true`}
                  className="text-[11px] font-bold text-[#111111] hover:underline flex items-center gap-1 font-mono"
                  title="Export all saved figures in 1 PDF compendium"
                >
                  <Download className="w-3 h-3" />
                  <span>Download All in 1 PDF</span>
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {savedFigures.map((fig, idx) => (
                  <div
                    key={fig.id}
                    onClick={() => {
                      setChartType(fig.chartType);
                      setJournalPreset(fig.journalPreset);
                      setColorPalette(fig.colorPalette);
                      setFigTitle(fig.title);
                      if (fig.columnMappings) {
                        try {
                          const maps = typeof fig.columnMappings === 'string' ? JSON.parse(fig.columnMappings) : fig.columnMappings;
                          if (maps.x) setXCol(maps.x);
                          if (maps.y) setYCol(maps.y);
                          if (maps.hue) setHueCol(maps.hue);
                        } catch {}
                      }
                      if (fig.figureConfig) {
                        try {
                          const cfg = typeof fig.figureConfig === 'string' ? JSON.parse(fig.figureConfig) : fig.figureConfig;
                          if (cfg.xLabel) setXLabel(cfg.xLabel);
                          if (cfg.yLabel) setYLabel(cfg.yLabel);
                          if (cfg.unitX) setUnitX(cfg.unitX);
                          if (cfg.unitY) setUnitY(cfg.unitY);
                        } catch {}
                      }
                    }}
                    className="p-3 bg-[#F7F7F2] border border-neutral-300 hover:border-black cursor-pointer transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between text-[9px] font-mono uppercase text-neutral-500">
                      <span>Figure {idx + 1} • {fig.chartType.replace(/_/g, ' ')}</span>
                      <span className="text-[#27C98A] font-bold">Report Linked</span>
                    </div>
                    <div className="font-bold text-xs text-[#111111] line-clamp-1">
                      {fig.title}
                    </div>
                    <div className="text-[9px] font-mono text-neutral-500 flex items-center justify-between pt-1">
                      <span>{fig.journalPreset.toUpperCase()} SPEC</span>
                      <span className="text-neutral-400">Click to load</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
