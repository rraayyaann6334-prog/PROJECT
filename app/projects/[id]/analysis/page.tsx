'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart3,
  Calculator,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Copy,
  Check,
  RotateCcw,
  BookOpen,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { recommendStatisticalAnalysis } from '@/lib/stats-engine';
import { ColumnMetadata } from '@/lib/data-processor';

export default function StatisticalAnalysisPage() {
  const params = useParams();
  const projectId = params?.id as string;

  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [columns, setColumns] = useState<ColumnMetadata[]>([]);
  const [pastAnalyses, setPastAnalyses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  // Form selections
  const [var1, setVar1] = useState('');
  const [var2, setVar2] = useState('');
  const [groupCol, setGroupCol] = useState('');
  const [testType, setTestType] = useState('ttest_ind');
  const [alpha, setAlpha] = useState(0.05);
  const [correction, setCorrection] = useState('none');
  const [analysisTitle, setAnalysisTitle] = useState('');

  // Active Result
  const [activeResult, setActiveResult] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Load project datasets and past analyses
  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/datasets?projectId=${projectId}`).then((r) => r.json()),
      fetch(`/api/projects/${projectId}`).then((r) => r.json()),
    ])
      .then(([datasetsData, projectData]) => {
        if (Array.isArray(datasetsData) && datasetsData.length > 0) {
          setDatasets(datasetsData);
          setSelectedDatasetId(datasetsData[0].id);
          try {
            const cols = JSON.parse(datasetsData[0].columnsMetadata || '[]');
            setColumns(cols);
            if (cols.length > 0) {
              setVar1(cols[0].name);
              if (cols.length > 1) setVar2(cols[1].name);
              const cat = cols.find((c: any) => c.type === 'categorical' || c.type === 'binary');
              if (cat) setGroupCol(cat.name);
            }
          } catch {}
        }
        if (projectData?.analyses) {
          setPastAnalyses(projectData.analyses);
          if (projectData.analyses.length > 0) {
            try {
              const latest = projectData.analyses[0];
              setActiveResult({
                results: JSON.parse(latest.results),
                interpretation: latest.interpretation,
                analysisType: latest.analysisType,
                title: latest.title,
              });
            } catch {}
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [projectId]);

  // When selected dataset changes, reload columns
  const handleDatasetChange = (dsId: string) => {
    setSelectedDatasetId(dsId);
    const ds = datasets.find((d) => d.id === dsId);
    if (ds) {
      try {
        const cols = JSON.parse(ds.columnsMetadata || '[]');
        setColumns(cols);
        if (cols.length > 0) {
          setVar1(cols[0].name);
          if (cols.length > 1) setVar2(cols[1].name);
          const cat = cols.find((c: any) => c.type === 'categorical' || c.type === 'binary');
          if (cat) setGroupCol(cat.name);
        }
      } catch {}
    }
  };

  // Compute recommendation automatically based on current variable types
  const recommendation = React.useMemo(() => {
    if (!var1) return null;
    const col1 = columns.find((c) => c.name === var1);
    const col2 = columns.find((c) => c.name === var2);
    if (!col1) return null;

    return recommendStatisticalAnalysis(
      col1.type,
      col2?.type,
      col1.uniqueCount,
      col2?.uniqueCount
    );
  }, [var1, var2, columns]);

  // Execute test
  const handleRunTest = async () => {
    setRunning(true);
    setAnalysisError(null);
    try {
      const selectedCols = testType === 'descriptive' ? [var1] : [var1, var2].filter(Boolean);

      const res = await fetch('/api/stats/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          datasetId: selectedDatasetId,
          analysisType: testType,
          columns: selectedCols,
          groupColumn: groupCol || undefined,
          parameters: { alpha, correction },
          title: analysisTitle || `${testType.toUpperCase()} on ${selectedCols.join(', ')}`,
          save: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Test failed');

      setActiveResult(data);
      if (data.analysis) {
        setPastAnalyses((prev) => [data.analysis, ...prev]);
      }
    } catch (err: any) {
      setAnalysisError(err.message || 'Error running statistical test');
    } finally {
      setRunning(false);
    }
  };

  const copyApaString = () => {
    const text =
      activeResult?.results?.apaString || activeResult?.interpretation || '';
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="border-b-2 border-[#111111] pb-4">
        <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
          HYPOTHESIS TESTING SUITE
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight">
          STATISTICAL ANALYSIS WORKSPACE
        </h1>
        <p className="text-xs text-neutral-600 font-mono mt-1">
          Automated recommendations, Welch’s t-tests, ANOVA, Mann-Whitney U, OLS regression, and APA statements.
        </p>
      </div>

      {analysisError && (
        <div className="bg-[#FFF5F5] border-2 border-red-600 p-4 flex items-center justify-between text-xs font-mono font-bold text-red-700 shadow-[2px_2px_0px_#dc2626]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{analysisError}</span>
          </div>
          <button onClick={() => setAnalysisError(null)} className="px-2 py-0.5 bg-white border border-red-300 hover:text-black">
            DISMISS
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Test Configuration Form */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
            <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider pb-2 border-b border-neutral-200">
              CONFIGURE STATISTICAL TEST
            </div>

            {/* Select Dataset */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                TARGET DATASET:
              </label>
              <select
                value={selectedDatasetId}
                onChange={(e) => handleDatasetChange(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rowCount} rows)
                  </option>
                ))}
              </select>
            </div>

            {/* Variable 1 */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                PRIMARY VARIABLE / DEPENDENT METRIC:
              </label>
              <select
                value={var1}
                onChange={(e) => setVar1(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              >
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Variable 2 / Group Column */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                SECONDARY VARIABLE / FACTOR / COHORT:
              </label>
              <select
                value={var2}
                onChange={(e) => {
                  setVar2(e.target.value);
                  setGroupCol(e.target.value);
                }}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              >
                <option value="">-- None (Single Variable) --</option>
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Statistical Test Selector */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                STATISTICAL TEST:
              </label>
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
              >
                <optgroup label="Parametric Hypothesis Tests">
                  <option value="ttest_ind">Independent Samples t-test (Welch’s & Student's)</option>
                  <option value="ttest_paired">Paired Samples t-test (Repeated Measures)</option>
                  <option value="anova_oneway">One-Way ANOVA (with Post-Hoc Comparisons)</option>
                  <option value="anova_rm">Repeated-Measures ANOVA (Within-Subjects)</option>
                </optgroup>
                <optgroup label="Non-Parametric Hypothesis Tests">
                  <option value="mann_whitney">Mann-Whitney U Test (Wilcoxon Rank-Sum)</option>
                  <option value="wilcoxon_signed">Wilcoxon Signed-Rank Test (Paired Non-Parametric)</option>
                  <option value="kruskal_wallis">Kruskal-Wallis Test (Non-Parametric ANOVA)</option>
                </optgroup>
                <optgroup label="Categorical & Contingency Tests">
                  <option value="chi_square">Chi-Square Test of Independence (with Yates Correction)</option>
                  <option value="fisher_exact">Fisher's Exact Test (Hypergeometric 2x2)</option>
                </optgroup>
                <optgroup label="Correlation & Statistical Modeling">
                  <option value="pearson_corr">Pearson Linear Correlation (r & 95% CI)</option>
                  <option value="spearman_corr">Spearman Rank Correlation (ρ Non-Parametric)</option>
                  <option value="linear_regression">Ordinary Least Squares (OLS) Linear Regression</option>
                  <option value="logistic_regression">Binary Logistic Regression (Odds Ratios, Wald z)</option>
                </optgroup>
                <optgroup label="Exploratory Profiling">
                  <option value="descriptive">Descriptive Statistics & Analytical 95% CIs</option>
                </optgroup>
              </select>
            </div>

            {/* Multiple Comparison Correction */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                MULTIPLE-COMPARISON ADJUSTMENT:
              </label>
              <select
                value={correction}
                onChange={(e) => setCorrection(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              >
                <option value="none">None (Standard Unadjusted p-values)</option>
                <option value="bonferroni">Bonferroni (Strict FWER Control)</option>
                <option value="holm">Holm-Bonferroni (Step-Down FWER)</option>
                <option value="fdr_bh">Benjamini-Hochberg (FDR False Discovery Rate)</option>
              </select>
            </div>

            {/* Alpha Level */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                SIGNIFICANCE LEVEL (α):
              </label>
              <div className="flex gap-2 font-mono text-xs">
                {[0.05, 0.01, 0.001].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAlpha(val)}
                    className={`flex-1 py-1 border ${
                      alpha === val
                        ? 'bg-[#111111] text-white font-bold border-black'
                        : 'bg-white text-neutral-700 border-neutral-300'
                    }`}
                  >
                    α = {val}
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                CUSTOM TITLE:
              </label>
              <input
                type="text"
                value={analysisTitle}
                onChange={(e) => setAnalysisTitle(e.target.value)}
                placeholder="e.g. Primary Endpoint: Drug 100mg vs Control"
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none focus:border-black"
              />
            </div>

            <button
              onClick={handleRunTest}
              disabled={running}
              className="w-full py-2.5 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Calculator className="w-4 h-4 text-black" />
              <span>{running ? 'CALCULATING INFERENCES...' : 'COMPUTE TEST STATISTIC'}</span>
            </button>
          </div>

          {/* Automated Recommendation Card */}
          {recommendation && (
            <div className="bg-[#FFFDE0] border-2 border-black p-4 shadow-[3px_3px_0px_#111111] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#111111] uppercase">
                <Sparkles className="w-4 h-4 text-[#111111] fill-[#FFE500]" />
                <span>RECOMMENDED BY INFERENCE ENGINE</span>
              </div>
              <h4 className="font-black text-sm text-[#111111]">
                {recommendation.testName}
              </h4>
              <p className="text-xs text-neutral-800 leading-relaxed">
                {recommendation.reason}
              </p>
              {recommendation.testType !== testType && (
                <button
                  onClick={() => setTestType(recommendation.testType)}
                  className="mt-1 px-3 py-1 bg-[#111111] text-white text-[11px] font-bold border border-black hover:bg-[#FFE500] hover:text-black transition-colors"
                >
                  APPLY RECOMMENDED TEST →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Active Results Output Card */}
        <div className="lg:col-span-7 space-y-6">
          {activeResult ? (
            <div className="bg-white border-2 border-[#111111] p-6 shadow-[3px_3px_0px_#111111] space-y-6">
              {/* Result Title & Significance Badge */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b-2 border-[#111111] gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-widest">
                    STATISTICAL OUTCOME
                  </span>
                  <h3 className="font-extrabold text-base text-[#111111]">
                    {activeResult.title || 'Analysis Result'}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {activeResult.results?.significant !== undefined && (
                    <span
                      className={`px-2 py-0.5 font-bold text-[10px] font-mono border border-black uppercase ${
                        activeResult.results.significant
                          ? 'bg-[#27C98A] text-black'
                          : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {activeResult.results.significant
                        ? 'STATISTICALLY SIGNIFICANT (p < α)'
                        : 'NON-SIGNIFICANT (p ≥ α)'}
                    </span>
                  )}
                </div>
              </div>

              {/* Exact Numerical Values Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-center">
                {activeResult.results?.tStatistic !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">t-STATISTIC</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.tStatistic}
                    </div>
                  </div>
                )}
                {activeResult.results?.fStatistic !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">F-STATISTIC</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.fStatistic}
                    </div>
                  </div>
                )}
                {activeResult.results?.uStatistic !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">U-STATISTIC</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.uStatistic}
                    </div>
                  </div>
                )}
                {activeResult.results?.chiSquare !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">χ² STATISTIC</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.chiSquare}
                    </div>
                  </div>
                )}
                {activeResult.results?.coefficient !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">CORRELATION (r / ρ)</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.coefficient}
                    </div>
                  </div>
                )}
                {activeResult.results?.rSquared !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">R² (VARIANCE EXP)</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.rSquared}
                    </div>
                  </div>
                )}
                {activeResult.results?.degreesOfFreedom !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">DEGREES OF FREEDOM (df)</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.degreesOfFreedom}
                    </div>
                  </div>
                )}
                {activeResult.results?.pValue !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">p-VALUE</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.pValue < 0.0001
                        ? '< .0001'
                        : activeResult.results.pValue}
                    </div>
                  </div>
                )}
                {activeResult.results?.cohensD !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">COHEN&apos;S d (EFFECT)</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.cohensD}
                    </div>
                  </div>
                )}
                {activeResult.results?.oddsRatio !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">ODDS RATIO (OR)</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.oddsRatio}
                    </div>
                  </div>
                )}
                {activeResult.results?.etaSquared !== undefined && (
                  <div className="p-2 bg-[#F7F7F2] border border-neutral-300">
                    <div className="text-[9px] text-neutral-500">η² (EFFECT SIZE)</div>
                    <div className="text-lg font-black text-[#111111]">
                      {activeResult.results.etaSquared}
                    </div>
                  </div>
                )}
              </div>

              {/* Practical Significance & Effect Size Badge */}
              {activeResult.results?.effectSizeMagnitude && (
                <div className="p-3 bg-white border border-[#111111] flex items-center justify-between text-xs font-mono">
                  <span className="text-neutral-600 font-bold">PRACTICAL / CLINICAL SIGNIFICANCE:</span>
                  <span className="font-extrabold px-2 py-0.5 bg-[#FFE500] text-black border border-black uppercase">
                    {activeResult.results.effectSizeMagnitude} Effect Size
                  </span>
                </div>
              )}

              {/* Assumptions & Diagnostics Warnings */}
              {activeResult.results?.warnings && activeResult.results.warnings.length > 0 && (
                <div className="p-3 bg-[#FFF5F5] border border-amber-600 space-y-1 font-mono text-xs">
                  <div className="font-bold text-amber-900 uppercase flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span>Statistical Assumption Diagnostics</span>
                  </div>
                  {activeResult.results.warnings.map((w: string, i: number) => (
                    <div key={i} className="text-neutral-700 text-[11px]">
                      • {w}
                    </div>
                  ))}
                </div>
              )}

              {/* Formal APA Manuscript Statement Card */}
              <div className="p-4 bg-[#F7F7F2] border border-[#111111] space-y-2">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-neutral-700">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#111111]" />
                    <span>APA / NATURE PUBLICATION STATEMENT</span>
                  </span>
                  <button
                    onClick={copyApaString}
                    className="flex items-center gap-1 px-2 py-0.5 bg-white border border-neutral-300 hover:border-black text-[10px]"
                  >
                    {copied ? <Check className="w-3 h-3 text-[#27C98A]" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'COPIED' : 'COPY'}</span>
                  </button>
                </div>
                <blockquote className="font-serif italic text-sm text-[#111111] bg-white p-3 border border-neutral-300 leading-relaxed select-text">
                  &ldquo;{activeResult.results?.apaString || activeResult.interpretation}&rdquo;
                </blockquote>
              </div>

              {/* Group Comparisons if ANOVA */}
              {activeResult.results?.postHocComparisons && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-[#111111]">
                    POST-HOC PAIRWISE COMPARISONS (BONFERRONI ADJUSTED)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono border-collapse">
                      <thead>
                        <tr className="border-b border-[#111111] bg-[#F7F7F2]">
                          <th className="p-1.5 text-left">COMPARISON</th>
                          <th className="p-1.5 text-right">MEAN DIFF</th>
                          <th className="p-1.5 text-right">ADJ p-VALUE</th>
                          <th className="p-1.5 text-right">SIGNIFICANCE</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {activeResult.results.postHocComparisons.map((c: any, idx: number) => (
                          <tr key={idx}>
                            <td className="p-1.5 font-bold">
                              {c.groupA} vs {c.groupB}
                            </td>
                            <td className="p-1.5 text-right">{c.diff}</td>
                            <td className="p-1.5 text-right">{c.pValue}</td>
                            <td className="p-1.5 text-right">
                              {c.significant ? (
                                <span className="text-[#27C98A] font-bold">p &lt; 0.05 *</span>
                              ) : (
                                <span className="text-neutral-400">ns</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Action to create figure based on these results */}
              <div className="pt-2 flex justify-end">
                <Link
                  href={`/projects/${projectId}/figures`}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#FFE500] text-black font-bold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
                >
                  <span>GENERATE SCIENTIFIC FIGURE FOR THIS TEST</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-[#111111] p-12 text-center text-xs font-mono text-neutral-500 shadow-[2px_2px_0px_#111111]">
              Select variables on the left and click &ldquo;Compute Test Statistic&rdquo; to execute analysis.
            </div>
          )}

          {/* Past Analyses Table */}
          {pastAnalyses.length > 0 && (
            <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#111111] pb-2 mb-2 border-b border-neutral-200">
                SAVED EXPERIMENTAL ANALYSES ({pastAnalyses.length})
              </div>
              <div className="divide-y divide-neutral-200 text-xs font-mono">
                {pastAnalyses.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => {
                      try {
                        setActiveResult({
                          results: JSON.parse(a.results),
                          interpretation: a.interpretation,
                          analysisType: a.analysisType,
                          title: a.title,
                        });
                      } catch {}
                    }}
                    className="py-2.5 flex items-center justify-between hover:bg-[#F7F7F2] px-2 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="font-bold text-[#111111]">{a.title}</div>
                      <div className="text-[10px] text-neutral-500 uppercase">
                        {a.analysisType} • {new Date(a.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="text-xs text-neutral-400 hover:text-black">
                      LOAD RESULTS →
                    </span>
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

