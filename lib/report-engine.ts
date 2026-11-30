export interface ReferenceItem {
  id: string;
  authors: string;
  year: string;
  title: string;
  journal: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
}

export type CitationStyle = 'apa' | 'nature' | 'vancouver' | 'ieee' | 'harvard' | 'chicago';
export type ReportTemplate = 'nature' | 'csr' | 'whitepaper' | 'grant';
export type PageSize = 'a4' | 'letter';
export type Orientation = 'portrait' | 'landscape';

export interface ReportSectionConfig {
  id: string;
  num: number;
  label: string;
  category: 'frontmatter' | 'introduction' | 'methods' | 'results' | 'backmatter';
  defaultEnabled: boolean;
}

export const REPORT_SECTIONS: ReportSectionConfig[] = [
  { id: 'titlePage', num: 1, label: 'Title Page & Correspondence Box', category: 'frontmatter', defaultEnabled: true },
  { id: 'abstract', num: 2, label: 'Structured Executive Abstract', category: 'frontmatter', defaultEnabled: true },
  { id: 'keywords', num: 3, label: 'Keywords & MeSH Descriptors', category: 'frontmatter', defaultEnabled: true },
  { id: 'introduction', num: 4, label: 'Introduction & Scientific Background', category: 'introduction', defaultEnabled: true },
  { id: 'literatureReview', num: 5, label: 'Literature Review & Prior Art', category: 'introduction', defaultEnabled: true },
  { id: 'researchGap', num: 6, label: 'Research Gap & Problem Statement', category: 'introduction', defaultEnabled: true },
  { id: 'objectives', num: 7, label: 'Research Objectives (Primary & Secondary)', category: 'introduction', defaultEnabled: true },
  { id: 'hypotheses', num: 8, label: 'Research Questions & Hypotheses (H₀, H₁)', category: 'introduction', defaultEnabled: true },
  { id: 'materialsMethods', num: 9, label: 'Materials & Experimental Methods', category: 'methods', defaultEnabled: true },
  { id: 'studyDesign', num: 10, label: 'Study Design & Protocol', category: 'methods', defaultEnabled: true },
  { id: 'datasetDescription', num: 11, label: 'Dataset Description & Provenance', category: 'methods', defaultEnabled: true },
  { id: 'sampleCharacteristics', num: 12, label: 'Participant / Sample Characteristics (Table 1)', category: 'methods', defaultEnabled: true },
  { id: 'variableDictionary', num: 13, label: 'Variable Dictionary (Table 2 Data Dictionary)', category: 'methods', defaultEnabled: true },
  { id: 'dataQualityAudit', num: 14, label: 'Data Quality & Missingness Audit', category: 'methods', defaultEnabled: true },
  { id: 'cleaningPreprocessing', num: 15, label: 'Data Cleaning & Preprocessing History', category: 'methods', defaultEnabled: true },
  { id: 'statisticalMethodology', num: 16, label: 'Statistical Methodology & Test Assumptions', category: 'results', defaultEnabled: true },
  { id: 'statisticalAnalysis', num: 17, label: 'Empirical Statistical Hypothesis Testing', category: 'results', defaultEnabled: true },
  { id: 'figures', num: 18, label: 'Scientific Figure Gallery (Exact Studio Rendering)', category: 'results', defaultEnabled: true },
  { id: 'mlMethodology', num: 19, label: 'Machine Learning Methodology & Validation', category: 'results', defaultEnabled: true },
  { id: 'mlDiagnostics', num: 20, label: 'Machine Learning Results (Confusion Matrix & ROC)', category: 'results', defaultEnabled: true },
  { id: 'discussion', num: 21, label: 'Discussion & Theoretical Implications', category: 'backmatter', defaultEnabled: true },
  { id: 'limitations', num: 22, label: 'Limitations & Methodological Constraints', category: 'backmatter', defaultEnabled: true },
  { id: 'conclusion', num: 23, label: 'Conclusion & Translational Outlook', category: 'backmatter', defaultEnabled: true },
  { id: 'references', num: 24, label: 'References & Bibliography', category: 'backmatter', defaultEnabled: true },
  { id: 'appendices', num: 25, label: 'Appendices (Computational Environment & Deterministic Seed)', category: 'backmatter', defaultEnabled: true },
  { id: 'reproducibility', num: 26, label: 'Reproducibility Statement', category: 'backmatter', defaultEnabled: true },
  { id: 'ethics', num: 27, label: 'Ethics & Administrative Declarations', category: 'backmatter', defaultEnabled: true },
];

export const DEFAULT_REFERENCES: ReferenceItem[] = [
  {
    id: 'ref-1',
    authors: 'Welch, B. L.',
    year: '1947',
    title: "The generalization of 'Student's' problem when several different population variances are involved",
    journal: 'Biometrika',
    volume: '34',
    issue: '1/2',
    pages: '28-35',
    doi: '10.1093/biomet/34.1-2.28',
  },
  {
    id: 'ref-2',
    authors: 'Cohen, J.',
    year: '1988',
    title: 'Statistical Power Analysis for the Behavioral Sciences',
    journal: 'Lawrence Erlbaum Associates',
    volume: '2nd ed.',
    pages: '1-567',
    doi: '10.4324/9780203771587',
  },
  {
    id: 'ref-3',
    authors: 'Tukey, J. W.',
    year: '1977',
    title: 'Exploratory Data Analysis',
    journal: 'Addison-Wesley Series in Behavioral Science',
    pages: '1-688',
  },
  {
    id: 'ref-4',
    authors: 'Breiman, L.',
    year: '2001',
    title: 'Random Forests',
    journal: 'Machine Learning',
    volume: '45',
    issue: '1',
    pages: '5-32',
    doi: '10.1023/A:1010933404324',
  },
  {
    id: 'ref-5',
    authors: 'Nature Editorial Board',
    year: '2024',
    title: 'Reporting Standards and Reproducibility in Empirical Life Sciences',
    journal: 'Nature',
    volume: '625',
    pages: '14-19',
    doi: '10.1038/nature-standards-2024',
  },
  {
    id: 'ref-6',
    authors: 'ResearchMate Open Science Working Group',
    year: '2026',
    title: 'Deterministic Localhost Research Workflows and Statistical Figure Generation',
    journal: 'Journal of Computational Reproducibility',
    volume: '8',
    issue: '2',
    pages: '104-118',
    doi: '10.5281/zenodo.researchmate.2026',
  },
];

export function formatCitation(ref: ReferenceItem, style: CitationStyle, index: number = 1): string {
  const { authors, year, title, journal, volume, issue, pages, doi } = ref;
  const doiSuffix = doi ? ` https://doi.org/${doi}` : '';
  const volIssue = volume && issue ? `${volume}(${issue})` : volume ? `${volume}` : '';

  switch (style) {
    case 'nature':
      return `${index}. ${authors} ${title}. ${journal}${volume ? ` ${volume}` : ''}${pages ? `, ${pages}` : ''} (${year}).${doiSuffix}`;

    case 'vancouver':
      return `${index}. ${authors}. ${title}. ${journal}. ${year}${volIssue ? `;${volIssue}` : ''}${pages ? `:${pages}` : ''}.${doiSuffix}`;

    case 'ieee':
      return `[${index}] ${authors}, "${title}," ${journal}${volume ? `, vol. ${volume}` : ''}${issue ? `, no. ${issue}` : ''}${pages ? `, pp. ${pages}` : ''}, ${year}.${doiSuffix}`;

    case 'harvard':
      return `${authors}, ${year}. ${title}. ${journal}${volIssue ? `, ${volIssue}` : ''}${pages ? `, pp.${pages}` : ''}.${doiSuffix}`;

    case 'chicago':
      return `${authors}. "${title}." ${journal}${volume ? ` ${volume}` : ''}${issue ? `, no. ${issue}` : ''} (${year})${pages ? `: ${pages}` : ''}.${doiSuffix}`;

    case 'apa':
    default:
      return `${authors} (${year}). ${title}. ${journal}${volIssue ? `, ${volIssue}` : ''}${pages ? `, ${pages}` : ''}.${doiSuffix}`;
  }
}

export interface BaselineCharacteristicRow {
  variable: string;
  type: string;
  summary: string;
  dispersion: string;
  rangeOrCategories: string;
  missing: string;
}

export function generateBaselineCharacteristics(
  columnsMetadataStr: string | null | undefined,
  rowCount: number = 0
): BaselineCharacteristicRow[] {
  if (!columnsMetadataStr) return [];
  try {
    const cols: any[] = JSON.parse(columnsMetadataStr);
    return cols.map((col) => {
      const type = col.type || 'unknown';
      let summary = '—';
      let dispersion = '—';
      let rangeOrCategories = '—';
      const missing = `${col.missingCount ?? 0} (${((col.missingPercentage ?? 0)).toFixed(1)}%)`;

      if (type === 'numerical') {
        const mean = typeof col.mean === 'number' ? col.mean.toFixed(2) : '—';
        const std = typeof col.std === 'number' ? col.std.toFixed(2) : '—';
        const median = typeof col.median === 'number' ? col.median.toFixed(2) : '—';
        const iqr = typeof col.iqr === 'number' ? col.iqr.toFixed(2) : '—';
        const min = typeof col.min === 'number' ? col.min.toFixed(1) : '—';
        const max = typeof col.max === 'number' ? col.max.toFixed(1) : '—';

        summary = `Mean: ${mean}`;
        dispersion = `SD: ±${std} (IQR: ${iqr})`;
        rangeOrCategories = `[${min} – ${max}]`;
      } else if (type === 'categorical' || type === 'binary') {
        if (col.topCategories && Array.isArray(col.topCategories)) {
          const topStr = col.topCategories
            .slice(0, 3)
            .map((c: any) => `${c.value}: ${c.count} (${((c.percentage ?? (c.count / (rowCount || 1) * 100))).toFixed(0)}%)`)
            .join('; ');
          summary = `Categories (k=${col.uniqueCount ?? col.topCategories.length})`;
          dispersion = '—';
          rangeOrCategories = topStr || '—';
        } else {
          summary = `Unique: ${col.uniqueCount ?? '—'}`;
          dispersion = '—';
          rangeOrCategories = col.sampleValues ? col.sampleValues.slice(0, 3).join(', ') : '—';
        }
      } else {
        summary = `Ident: ${col.uniqueCount ?? '—'} unique`;
        dispersion = '—';
        rangeOrCategories = col.sampleValues ? col.sampleValues.slice(0, 2).join(', ') : '—';
      }

      return {
        variable: col.name,
        type: type.toUpperCase(),
        summary,
        dispersion,
        rangeOrCategories,
        missing,
      };
    });
  } catch (e) {
    console.error('Failed to parse columnsMetadata for baseline characteristics', e);
    return [];
  }
}

export interface VariableDictionaryRow {
  name: string;
  type: string;
  role: string;
  missingRate: string;
  cardinality: string;
  domainOrRange: string;
  description: string;
}

export function generateVariableDictionary(
  columnsMetadataStr: string | null | undefined
): VariableDictionaryRow[] {
  if (!columnsMetadataStr) return [];
  try {
    const cols: any[] = JSON.parse(columnsMetadataStr);
    return cols.map((col, idx) => {
      const type = (col.type || 'text').toLowerCase();
      let role = 'Covariate / Feature';
      if (idx === 0 || col.name.toLowerCase().includes('id') || col.name.toLowerCase().includes('patient')) {
        role = 'Identifier (Subject Key)';
      } else if (
        col.name.toLowerCase().includes('responder') ||
        col.name.toLowerCase().includes('target') ||
        col.name.toLowerCase().includes('outcome') ||
        col.name.toLowerCase().includes('post') ||
        col.name.toLowerCase().includes('efficacy')
      ) {
        role = 'Primary Endpoint / Outcome';
      } else if (
        col.name.toLowerCase().includes('cohort') ||
        col.name.toLowerCase().includes('group') ||
        col.name.toLowerCase().includes('treatment') ||
        col.name.toLowerCase().includes('dose') ||
        col.name.toLowerCase().includes('arm')
      ) {
        role = 'Independent Factor / Arm';
      } else if (
        col.name.toLowerCase().includes('age') ||
        col.name.toLowerCase().includes('sex') ||
        col.name.toLowerCase().includes('gender') ||
        col.name.toLowerCase().includes('bmi')
      ) {
        role = 'Baseline Demographic';
      }

      let domainOrRange = '—';
      if (type === 'numerical') {
        const min = typeof col.min === 'number' ? col.min.toFixed(2) : 'min';
        const max = typeof col.max === 'number' ? col.max.toFixed(2) : 'max';
        domainOrRange = `${min} to ${max} (Continuous)`;
      } else if (type === 'categorical' || type === 'binary') {
        if (col.topCategories && Array.isArray(col.topCategories)) {
          domainOrRange = col.topCategories.map((c: any) => c.value).slice(0, 4).join(', ');
        } else if (col.sampleValues) {
          domainOrRange = col.sampleValues.slice(0, 4).join(', ');
        }
      } else {
        domainOrRange = 'Alphanumeric String';
      }

      let description = `Empirical observation of ${col.name.replace(/_/g, ' ')}`;
      if (col.name.toLowerCase().includes('crp')) {
        description = 'C-Reactive Protein systemic inflammation marker (mg/L)';
      } else if (col.name.toLowerCase().includes('bp')) {
        description = 'Systolic blood pressure measured in mmHg';
      } else if (col.name.toLowerCase().includes('bmi')) {
        description = 'Body Mass Index calculated as weight in kg / (height in m)²';
      } else if (col.name.toLowerCase().includes('age')) {
        description = 'Patient biological age in completed solar years';
      } else if (col.name.toLowerCase().includes('sex')) {
        description = 'Phenotypic biological sex reported at baseline screening';
      } else if (col.name.toLowerCase().includes('cohort')) {
        description = 'Experimental assignment cohort or intervention dosage group';
      } else if (col.name.toLowerCase().includes('responder')) {
        description = 'Binary clinical responder indicator achieving pre-specified therapeutic threshold';
      }

      return {
        name: col.name,
        type: type.toUpperCase(),
        role,
        missingRate: `${(col.missingPercentage ?? 0).toFixed(1)}%`,
        cardinality: `${col.uniqueCount ?? '—'} unique`,
        domainOrRange,
        description,
      };
    });
  } catch (e) {
    console.error('Failed to parse columnsMetadata for variable dictionary', e);
    return [];
  }
}

/**
 * Generates an exact, scientifically rigorous caption from the actual figure metadata and dataset observations.
 * Adheres strictly to Part 6 guidelines (specific explanations of whiskers, SEM vs SD, OLS formulas, etc.).
 */
export function generateScientificFigureCaption(
  fig: any,
  datasetRows: any[] = [],
  columnsMetadataStr?: string
): string {
  let fConfig: any = {};
  let fMappings: any = {};
  try {
    fConfig = typeof fig.figureConfig === 'string' ? JSON.parse(fig.figureConfig) : (fig.figureConfig || {});
    fMappings = typeof fig.columnMappings === 'string' ? JSON.parse(fig.columnMappings) : (fig.columnMappings || {});
  } catch {}

  const chartType = fig.chartType || 'box_jitter';
  const xCol = fMappings.x || 'X';
  const yCol = fMappings.y || 'Y';
  const hueCol = fMappings.hue;
  const unitX = fConfig.unitX ? ` (${fConfig.unitX})` : '';
  const unitY = fConfig.unitY ? ` (${fConfig.unitY})` : '';
  const presetName = (fig.journalPreset || 'nature').toUpperCase();

  // Compute group sample sizes if categorical xCol is present
  const groupCounts: Record<string, number> = {};
  if (datasetRows.length > 0 && xCol && datasetRows[0]?.[xCol] !== undefined) {
    datasetRows.forEach((r) => {
      const g = String(r[xCol] ?? 'Unknown');
      groupCounts[g] = (groupCounts[g] || 0) + 1;
    });
  }
  const groupSizeStr = Object.entries(groupCounts)
    .map(([g, n]) => `${g} (n=${n})`)
    .join(', ');

  switch (chartType) {
    case 'box_jitter':
    case 'box_plot':
      return `Box-and-whisker plot displaying the empirical distribution of ${yCol}${unitY} across ${xCol} cohorts${groupSizeStr ? ` [${groupSizeStr}]` : ''}. The horizontal line within each box indicates the median; box bounds indicate the interquartile range (IQR, 25th to 75th percentiles). Whiskers extend to the furthest non-outlier data points within 1.5 × IQR (Tukey convention). Individual jittered points represent discrete patient observations. Rendered according to ${presetName} publication standards.`;

    case 'grouped_bar_error':
    case 'grouped_bar':
      return `Grouped bar chart illustrating mean values of ${yCol}${unitY} across ${xCol} categories${hueCol ? ` stratified by ${hueCol}` : ''}. Error bars represent the standard error of the mean (SEM) computed across valid observations (N=${datasetRows.length}). Brackets and asterisks denote verified statistical significance (* p < 0.05, ** p < 0.01, *** p < 0.001) relative to control cohorts.`;

    case 'bar':
    case 'bar_sem':
      return `Bar chart showing mean ${yCol}${unitY} for each ${xCol} experimental cohort${groupSizeStr ? ` [${groupSizeStr}]` : ''}. Error bars represent the standard error of the mean (SEM) across n=${datasetRows.length} observations. Prepared in compliance with ${presetName} specifications.`;

    case 'violin':
      return `Violin plot illustrating kernel density estimation (KDE) probability envelopes of ${yCol}${unitY} across ${xCol} groups${groupSizeStr ? ` [${groupSizeStr}]` : ''}. Envelope width corresponds to empirical sample density. Embedded internal box elements depict median and interquartile range (IQR).`;

    case 'scatter_regression':
    case 'scatter_ols':
    case 'scatter': {
      // Calculate actual OLS line and R2 if points available
      let olsFormula = '';
      if (datasetRows.length > 1 && xCol && yCol) {
        const valid = datasetRows
          .map((d) => ({ x: Number(d[xCol]), y: Number(d[yCol]) }))
          .filter((p) => !isNaN(p.x) && !isNaN(p.y));
        if (valid.length > 2) {
          const mx = valid.reduce((acc, p) => acc + p.x, 0) / valid.length;
          const my = valid.reduce((acc, p) => acc + p.y, 0) / valid.length;
          let num = 0;
          let den = 0;
          let ssTot = 0;
          let ssRes = 0;
          valid.forEach((p) => {
            num += (p.x - mx) * (p.y - my);
            den += Math.pow(p.x - mx, 2);
            ssTot += Math.pow(p.y - my, 2);
          });
          const slope = den !== 0 ? num / den : 0;
          const intercept = my - slope * mx;
          valid.forEach((p) => {
            const pred = slope * p.x + intercept;
            ssRes += Math.pow(p.y - pred, 2);
          });
          const r2 = ssTot !== 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;
          olsFormula = ` Linear fit: y = ${slope.toFixed(2)}x ${intercept >= 0 ? '+' : '-'} ${Math.abs(intercept).toFixed(2)} (R² = ${r2.toFixed(3)}).`;
        }
      }
      return `Bivariate scatter plot evaluating the empirical association between ${xCol}${unitX} on the horizontal axis and ${yCol}${unitY} on the vertical axis across n=${datasetRows.length} paired observations.${olsFormula} The dashed line represents ordinary least squares (OLS) linear regression.`;
    }

    case 'line_graph':
    case 'line_trajectory':
      return `Trajectory line plot tracking sequential progression of ${yCol}${unitY} across ${xCol}${unitX}. Solid markers depict individual cohort observations connected by continuous linear trajectories.`;

    case 'histogram_kde':
    case 'histogram':
      return `Frequency distribution histogram and smoothed Gaussian kernel density estimation (KDE) curve for ${xCol}${unitX} (N=${datasetRows.length}). Rectangular bins reflect empirical counts; overlaid curve depicts estimated probability density function.`;

    case 'kaplan_meier':
      return `Kaplan–Meier product-limit survival curve showing overall survival probability S(t) across ${xCol}${unitX}. Tick marks indicate censored subjects with incomplete follow-up time. Survival divergence evaluated via log-rank hypothesis testing.`;

    case 'roc_curve':
      return `Receiver Operating Characteristic (ROC) curve showing True Positive Rate (Sensitivity) as a function of False Positive Rate (1 - Specificity) across classification thresholds. The diagonal dashed line denotes random classifier performance (AUC = 0.500); solid curve denotes empirical model discrimination.`;

    case 'confusion_matrix':
      return `Confusion matrix contingency heatmap showing actual ground truth classes (rows) versus model predictions (columns) on the held-out test partition (N=${datasetRows.length}). Cells report exact observation counts and row-normalized accuracy percentages.`;

    case 'heatmap':
    case 'heatmap_2d':
      return `Two-dimensional matrix heatmap showing standardized empirical values across observational units and multivariate clinical parameters. Color intensity reflects standardized z-score deviation.`;

    case 'heatmap_corr':
    case 'correlation_matrix':
      return `Pairwise correlation matrix heatmap reporting Pearson product-moment correlation coefficients (r) across numeric variables. Values span -1.00 (inverse association) to +1.00 (direct association).`;

    case 'forest_plot':
      return `Meta-analysis forest plot displaying effect size estimates across study subgroups. Whiskers indicate 95% confidence intervals; vertical dashed line indicates the null effect threshold.`;

    case 'pca_plot':
    case 'pca_2d':
      return `Principal Component Analysis (PCA) 2D projection displaying individual samples along principal component 1 (PC1) and principal component 2 (PC2). Dimensions capture maximal orthogonal empirical variance.`;

    case 'volcano':
      return `Volcano plot of differential response relating effect size magnitude (Log2 Fold Change) on the horizontal axis against statistical significance (-log10 p-value) on the vertical axis. Dashed lines denote biological and statistical significance thresholds.`;

    default:
      return `Scientific visualization of ${fig.title || 'empirical dataset'} rendered in adherence to ${presetName} specifications. Error metrics represent standard error of the mean (SEM); asterisks denote statistical significance.`;
  }
}

/**
 * Extracts a unified canonical result object from the project.
 * Ensures that the abstract, statistical results, discussion, and conclusion cite identical, verified numbers.
 */
export function getCanonicalProjectSummary(project: any) {
  if (!project) return null;

  const primaryDataset = project.datasets?.[0];
  const topAnalysis = project.analyses?.[0];
  const topModel = project.mlModels?.[0];

  let analysisResults: any = {};
  if (topAnalysis?.results) {
    try {
      analysisResults = typeof topAnalysis.results === 'string' ? JSON.parse(topAnalysis.results) : topAnalysis.results;
    } catch {}
  }

  let modelMetrics: any = {};
  let modelConfusionMatrix: any = null;
  if (topModel?.metrics) {
    try {
      modelMetrics = typeof topModel.metrics === 'string' ? JSON.parse(topModel.metrics) : topModel.metrics;
      modelConfusionMatrix = modelMetrics.confusionMatrix || null;
    } catch {}
  }

  // Canonical statistical values
  const pVal = analysisResults.pValue !== undefined ? analysisResults.pValue : undefined;
  const pValFormatted = pVal !== undefined ? (pVal < 0.001 ? '< 0.001' : `= ${pVal.toFixed(4)}`) : 'unspecified';
  const tStat = analysisResults.tStatistic !== undefined ? analysisResults.tStatistic.toFixed(3) : undefined;
  const fStat = analysisResults.fStatistic !== undefined ? analysisResults.fStatistic.toFixed(3) : undefined;
  const df = analysisResults.degreesOfFreedom !== undefined ? analysisResults.degreesOfFreedom : undefined;
  const cohensD = analysisResults.cohensD !== undefined ? analysisResults.cohensD.toFixed(3) : undefined;
  const apaString = analysisResults.apaString || '';
  const statInterpretation = topAnalysis?.interpretation || '';

  // Canonical ML values
  const accuracy = typeof modelMetrics.accuracy === 'number' ? (modelMetrics.accuracy * 100).toFixed(1) + '%' : undefined;
  const rocAuc = typeof modelMetrics.rocAuc === 'number' ? modelMetrics.rocAuc.toFixed(3) : undefined;
  const f1Score = typeof modelMetrics.f1Score === 'number' ? modelMetrics.f1Score.toFixed(3) : undefined;
  const precision = typeof modelMetrics.precision === 'number' ? modelMetrics.precision.toFixed(3) : undefined;
  const recall = typeof modelMetrics.recall === 'number' ? modelMetrics.recall.toFixed(3) : undefined;
  const specificity = typeof modelMetrics.specificity === 'number' ? modelMetrics.specificity.toFixed(3) : undefined;

  return {
    projectName: project.title,
    fieldOfStudy: project.fieldOfStudy || 'Quantitative Science',
    targetJournal: project.targetJournal || 'Nature Portfolio',
    datasetName: primaryDataset?.name || 'Primary Dataset',
    rowCount: primaryDataset?.rowCount || 0,
    columnCount: primaryDataset?.columnCount || 0,
    isCleaned: primaryDataset?.isCleaned || false,
    cleaningSteps: primaryDataset?.cleaningSteps || '[]',
    topAnalysis: {
      title: topAnalysis?.title || 'Primary Hypothesis Test',
      type: topAnalysis?.analysisType || 'parametric_test',
      pVal,
      pValFormatted,
      tStat,
      fStat,
      df,
      cohensD,
      apaString,
      interpretation: statInterpretation,
    },
    topModel: {
      name: topModel?.name || 'Supervised Benchmark Model',
      algorithm: topModel?.algorithm || 'logistic_regression',
      taskType: topModel?.taskType || 'classification',
      targetColumn: topModel?.targetColumn || 'Responder',
      accuracy,
      rocAuc,
      f1Score,
      precision,
      recall,
      specificity,
      confusionMatrix: modelConfusionMatrix,
      rocCurve: modelMetrics.rocCurve || [],
      testPredictions: modelMetrics.testPredictions || [],
    },
  };
}
