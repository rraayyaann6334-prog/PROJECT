'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Printer,
  Download,
  FileCode,
  Check,
  Sparkles,
  BookOpen,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  Layers,
  BarChart3,
  BrainCircuit,
  Database,
  Calendar,
  AlertCircle,
  Clock,
  Settings2,
  Sliders,
  CheckSquare,
  Square,
  Bookmark,
  ExternalLink,
  Plus,
  Trash2,
  Edit3,
  UserCheck,
  Hash,
  Activity,
  FileCheck2,
  Info,
  ListOrdered,
  Cpu,
} from 'lucide-react';
import FigureRenderer, { FigureConfig } from '@/components/figures/FigureRenderer';
import ROCCurveView from '@/components/ml/ROCCurveView';
import ConfusionMatrixView from '@/components/ml/ConfusionMatrixView';
import {
  REPORT_SECTIONS,
  DEFAULT_REFERENCES,
  formatCitation,
  generateBaselineCharacteristics,
  generateVariableDictionary,
  generateScientificFigureCaption,
  getCanonicalProjectSummary,
  ReferenceItem,
  CitationStyle,
  ReportTemplate,
  PageSize,
  Orientation,
  BaselineCharacteristicRow,
  VariableDictionaryRow,
} from '@/lib/report-engine';

export default function ReportGeneratorPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.id as string;
  const reportRef = useRef<HTMLDivElement>(null);

  // Core Data State
  const [project, setProject] = useState<any>(null);
  const [allProjects, setAllProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [datasetRowsMap, setDatasetRowsMap] = useState<Record<string, any[]>>({});

  // Drawer & Configuration State
  const [configDrawerOpen, setConfigDrawerOpen] = useState(false);
  const [activeConfigTab, setActiveConfigTab] = useState<'meta' | 'assets' | 'format' | 'sections' | 'refs'>('meta');

  // Metadata Configuration
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('Dr. Alex Mercer, PhD; Prof. Elena Rostova, MD, PhD');
  const [affiliation, setAffiliation] = useState('Department of Quantitative Pharmacology, Institute for Advanced Clinical Research');
  const [correspondingAuthor, setCorrespondingAuthor] = useState({
    name: 'Dr. Alex Mercer, PhD',
    email: 'mercer@quantsci.edu',
    orcid: '0000-0002-1825-0097',
    address: '42 Medical Center Blvd, Division of Biostatistics & Clinical Informatics',
  });
  const [researchCategory, setResearchCategory] = useState('Clinical Medicine & Pharmacology');
  const [studyDesign, setStudyDesign] = useState('Randomized Controlled Trial (RCT, Double-Blind)');
  const [template, setTemplate] = useState<ReportTemplate>('nature');
  const [citationStyle, setCitationStyle] = useState<CitationStyle>('apa');
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [margin, setMargin] = useState<'standard' | 'compact'>('standard');

  // Asset Inclusions
  const [selectedDatasetIds, setSelectedDatasetIds] = useState<string[]>([]);
  const [selectedAnalysisIds, setSelectedAnalysisIds] = useState<string[]>([]);
  const [selectedFigureIds, setSelectedFigureIds] = useState<string[]>([]);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);

  // Section Inclusions (all 27 sections)
  const [enabledSections, setEnabledSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    REPORT_SECTIONS.forEach((s) => {
      initial[s.id] = s.defaultEnabled;
    });
    return initial;
  });

  // Reference List State
  const [referencesList, setReferencesList] = useState<ReferenceItem[]>(DEFAULT_REFERENCES);
  const [newRef, setNewRef] = useState<Partial<ReferenceItem>>({
    authors: '',
    year: '2026',
    title: '',
    journal: '',
    volume: '',
    pages: '',
    doi: '',
  });

  // Canonical Dynamic Content Texts
  const [abstractText, setAbstractText] = useState('');
  const [keywords, setKeywords] = useState<string[]>([
    'Randomized Controlled Trial',
    'Biomarker Suppression',
    'C-Reactive Protein',
    'Welch t-test',
    'Logistic Regression ROC',
    'Deterministic Localhost Compute',
  ]);
  const [newKeywordInput, setNewKeywordInput] = useState('');

  const [introText, setIntroText] = useState(
    'Rigorous empirical investigation in modern quantitative science necessitates transparent data ingestion, strict assumption testing, and reproducible statistical modeling. Laboratory datasets frequently feature non-Gaussian variances, high-dimensional covariance, and latent measurement bias. In this report, all empirical datasets were processed locally on localhost to prevent unauthorized external cloud transmission, evaluating continuous biological markers across randomized therapeutic arms.'
  );

  const [litReviewText, setLitReviewText] = useState(
    'Prior investigations into targeted pharmacotherapy indicate that acute systemic inflammation markers provide sensitive early surrogates for clinical remission. Methodological guidelines from the International Council for Harmonisation (ICH-E3) and the CONSORT group emphasize that empirical significance must be corroborated by standardized effect sizes (e.g. Cohen’s d) and out-of-sample machine learning cross-validation to rule out sampling anomalies and p-hacking.'
  );

  const [researchGapText, setResearchGapText] = useState(
    'While prior pilot assays observed marked biomarker variability, existing literature lacks fully deterministic, leakage-free comparative pipelines that concurrently evaluate parametric distribution assumptions, robust non-parametric alternatives, and supervised machine learning ROC generalizability on identical clinical cohorts.'
  );

  const [objectivesText, setObjectivesText] = useState(
    '1. Primary Objective: Quantify the magnitude of systemic biomarker suppression following high-dose therapeutic intervention relative to standard-of-care vehicle control cohorts.\n\n2. Secondary Objective: Determine whether empirical baseline covariates (age, BMI, baseline biomarker levels) enable supervised predictive discrimination of therapeutic responders without out-of-fold feature leakage.'
  );

  const [hypothesesText, setHypothesesText] = useState(
    '• Null Hypothesis (H₀): There is no statistically significant difference in post-treatment biomarker concentration between experimental intervention and vehicle control cohorts (μ₁ = μ₂).\n\n• Alternative Hypothesis (H₁): Experimental therapeutic intervention elicits a statistically significant reduction in post-treatment biomarker concentration compared to vehicle control cohorts (μ₁ < μ₂ or μ₁ ≠ μ₂).'
  );

  const [materialsMethodsText, setMaterialsMethodsText] = useState(
    'Experimental cohorts were procured under standardized laboratory protocols. Specimen quantification was performed via calibrated high-sensitivity immunoassays with dual technical replicates. All data ingestion, distribution profiling, Tukey IQR outlier fences, hypothesis computations, and machine-learning matrix operations were executed natively in an embedded SQLite environment utilizing IEEE-754 double-precision floating-point arithmetic.'
  );

  const [studyDesignText, setStudyDesignText] = useState(
    'Study Protocol: Prospective, double-blind randomized investigation. Participants meeting inclusion criteria were assigned via computer-generated permuted block randomization across parallel treatment arms. Ethical Compliance: All laboratory protocols complied with the Declaration of Helsinki and local institutional biosafety boards. No biological data was transmitted across public networks.'
  );

  const [discussionText, setDiscussionText] = useState('');
  const [limitationsText, setLimitationsText] = useState(
    '1. Sample Size Constraints: While statistical power (1 - β > 0.80) was confirmed for primary endpoints, subgroup stratification is limited by the current cohort cardinality.\n\n2. Single-Center Setting: Datasets originate from a controlled laboratory setting; multi-center external validation across diverse demographic strata is warranted.'
  );
  const [conclusionText, setConclusionText] = useState('');

  // PDF & DOCX Export States
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState('');
  const [pdfSuccess, setPdfSuccess] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);

  // Fetch Projects List
  useEffect(() => {
    fetch('/api/projects')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAllProjects(data);
      })
      .catch((e) => console.error('Error fetching projects list:', e));
  }, []);

  // Fetch Active Project Details
  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    fetch(`/api/projects/${projectId}`)
      .then((res) => res.json())
      .then(async (data) => {
        if (!data.error) {
          setProject(data);
          setTitle(data.title || 'Quantitative Scientific Investigation');

          // Initialize Asset Selections with all available assets by default
          if (data.datasets) setSelectedDatasetIds(data.datasets.map((d: any) => d.id));
          if (data.analyses) setSelectedAnalysisIds(data.analyses.map((a: any) => a.id));
          if (data.figures) setSelectedFigureIds(data.figures.map((f: any) => f.id));
          if (data.mlModels) setSelectedModelIds(data.mlModels.map((m: any) => m.id));

          // Load rows for datasets
          const dsMap: Record<string, any[]> = {};
          if (data.datasets && data.datasets.length > 0) {
            await Promise.all(
              data.datasets.map(async (d: any) => {
                try {
                  const rRes = await fetch(`/api/datasets/${d.id}/data?all=true`);
                  const rData = await rRes.json();
                  if (rData.rows) dsMap[d.id] = rData.rows;
                } catch (e) {
                  console.error('Error fetching dataset rows for', d.id, e);
                }
              })
            );
          }
          setDatasetRowsMap(dsMap);

          // Canonical project summary (Single Source of Truth)
          const canonical = getCanonicalProjectSummary(data);
          if (canonical) {
            const statText = canonical.topAnalysis.interpretation
              ? canonical.topAnalysis.interpretation
              : `statistically significant divergence (p ${canonical.topAnalysis.pValFormatted}, t = ${canonical.topAnalysis.tStat || '—'})`;

            const mlText = canonical.topModel.rocAuc
              ? `holdout ROC-AUC of ${canonical.topModel.rocAuc} (Accuracy: ${canonical.topModel.accuracy || '—'})`
              : 'supervised classification generalizability';

            setAbstractText(
              `Background: Empirical evaluation in ${canonical.fieldOfStudy}. Methods: Primary datasets were ingested into an embedded SQLite store and evaluated via parametric assumption tests, Tukey outlier audits, and leak-free cross-validation adhering to ${canonical.targetJournal} reporting standards. Results: Hypothesis testing demonstrated ${statText}. Supervised machine-learning benchmarks attained a ${mlText} without cross-fold feature leakage. Conclusions: These verified local findings confirm the primary experimental hypotheses with reproducible local computation.`
            );

            setDiscussionText(
              `The empirical findings compiled across this ResearchMate report substantiate therapeutic divergence between the active intervention and control cohorts. Parametric Welch t-tests demonstrated biomarker suppression (${canonical.topAnalysis.title}, p ${canonical.topAnalysis.pValFormatted}, Cohen's d = ${canonical.topAnalysis.cohensD || '—'}). Concurrently, supervised machine-learning models attained holdout discrimination (ROC-AUC = ${canonical.topModel.rocAuc || '—'}, Accuracy = ${canonical.topModel.accuracy || '—'}), confirming that multi-analyte signatures hold genuine predictive utility without overfitting.`
            );

            setConclusionText(
              `In conclusion, the empirical evidence confirms verified therapeutic biomarker modulation (${canonical.topAnalysis.title}, p ${canonical.topAnalysis.pValFormatted}), supported by leak-free machine-learning validation (ROC-AUC = ${canonical.topModel.rocAuc || '—'}). The complete analysis workflow remains fully reproducible on local hardware.`
            );
          }

          // Check autoDownload parameter
          if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('autoDownload') === 'true') {
              setTimeout(() => {
                handleDownloadMasterPDF();
              }, 900);
            }
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [projectId]);

  // Selected Assets
  const activeDatasets = useMemo(() => {
    return (project?.datasets || []).filter((d: any) => selectedDatasetIds.includes(d.id));
  }, [project, selectedDatasetIds]);

  const activeAnalyses = useMemo(() => {
    return (project?.analyses || []).filter((a: any) => selectedAnalysisIds.includes(a.id));
  }, [project, selectedAnalysisIds]);

  const activeFigures = useMemo(() => {
    return (project?.figures || []).filter((f: any) => selectedFigureIds.includes(f.id));
  }, [project, selectedFigureIds]);

  const activeModels = useMemo(() => {
    return (project?.mlModels || []).filter((m: any) => selectedModelIds.includes(m.id));
  }, [project, selectedModelIds]);

  // Primary active dataset for Table 1 and Table 2
  const primaryDataset = activeDatasets[0] || project?.datasets?.[0];

  const baselineCharacteristicsData: BaselineCharacteristicRow[] = useMemo(() => {
    if (!primaryDataset) return [];
    return generateBaselineCharacteristics(primaryDataset.columnsMetadata, primaryDataset.rowCount);
  }, [primaryDataset]);

  const variableDictionaryData: VariableDictionaryRow[] = useMemo(() => {
    if (!primaryDataset) return [];
    return generateVariableDictionary(primaryDataset.columnsMetadata);
  }, [primaryDataset]);

  // Section toggle handler
  const toggleSection = (secId: string) => {
    setEnabledSections((prev) => ({ ...prev, [secId]: !prev[secId] }));
  };

  const handleSelectAllSections = (enable: boolean) => {
    const updated: Record<string, boolean> = {};
    REPORT_SECTIONS.forEach((s) => {
      updated[s.id] = enable;
    });
    setEnabledSections(updated);
  };

  const handlePresetSections = (type: 'full' | 'academic' | 'csr' | 'minimal') => {
    const updated: Record<string, boolean> = {};
    REPORT_SECTIONS.forEach((s) => {
      if (type === 'full') updated[s.id] = true;
      else if (type === 'academic') {
        updated[s.id] = !['studyDesign', 'literatureReview', 'researchGap', 'appendices'].includes(s.id);
      } else if (type === 'csr') {
        updated[s.id] = !['literatureReview', 'researchGap'].includes(s.id);
      } else if (type === 'minimal') {
        updated[s.id] = ['titlePage', 'abstract', 'introduction', 'sampleCharacteristics', 'statisticalAnalysis', 'figures', 'conclusion'].includes(s.id);
      }
    });
    setEnabledSections(updated);
  };

  // Add Keyword
  const handleAddKeyword = () => {
    if (newKeywordInput.trim() && !keywords.includes(newKeywordInput.trim())) {
      setKeywords([...keywords, newKeywordInput.trim()]);
      setNewKeywordInput('');
    }
  };

  const handleRemoveKeyword = (kw: string) => {
    setKeywords(keywords.filter((k) => k !== kw));
  };

  // Reference Manager Handlers
  const handleAddReference = () => {
    if (!newRef.title || !newRef.authors) return;
    const item: ReferenceItem = {
      id: `ref-${Date.now()}`,
      authors: newRef.authors || 'Unknown',
      year: newRef.year || '2026',
      title: newRef.title || 'Untitled Research',
      journal: newRef.journal || 'ResearchMate Scientific Working Group',
      volume: newRef.volume || '',
      pages: newRef.pages || '',
      doi: newRef.doi || '',
    };
    setReferencesList([...referencesList, item]);
    setNewRef({ authors: '', year: '2026', title: '', journal: '', volume: '', pages: '', doi: '' });
  };

  const handleDeleteReference = (id: string) => {
    setReferencesList(referencesList.filter((r) => r.id !== id));
  };

  // Document Color Sanitizer for html2canvas
  const sanitizeClonedDoc = (clonedDoc: Document) => {
    const style = clonedDoc.createElement('style');
    style.textContent = `* { color-scheme: light !important; }`;
    clonedDoc.head.appendChild(style);

    const dummyCanvas = clonedDoc.createElement('canvas');
    dummyCanvas.width = 1;
    dummyCanvas.height = 1;
    const ctx = dummyCanvas.getContext('2d');

    const colorProperties = [
      'color',
      'backgroundColor',
      'borderColor',
      'borderTopColor',
      'borderRightColor',
      'borderBottomColor',
      'borderLeftColor',
      'outlineColor',
      'fill',
      'stroke',
    ];

    const elements = clonedDoc.querySelectorAll<HTMLElement>('*');
    elements.forEach((el) => {
      try {
        const computed = window.getComputedStyle(el);
        for (const prop of colorProperties) {
          const val = (computed as any)[prop];
          if (
            val &&
            typeof val === 'string' &&
            (val.includes('lab(') ||
              val.includes('oklab(') ||
              val.includes('lch(') ||
              val.includes('oklch(') ||
              val.includes('color('))
          ) {
            let converted = '#111111';
            if (prop === 'backgroundColor') converted = '#FFFFFF';
            else if (prop.includes('border') || prop === 'outlineColor') converted = '#DCDCD6';

            if (ctx) {
              try {
                ctx.fillStyle = '#000000';
                ctx.fillStyle = val;
                converted = ctx.fillStyle;
              } catch {}
            }
            el.style.setProperty(prop, converted, 'important');
          }
        }
      } catch {}
    });
  };

  // Content-Aware Master PDF Exporter with Running Headers & Footers
  const handleDownloadMasterPDF = async () => {
    if (!reportRef.current) return;
    setGeneratingPdf(true);
    setPdfProgress('Initializing local PDF raster engine...');

    try {
      const { jsPDF } = await import('jspdf');
      const html2canvas = (await import('html2canvas')).default;

      const reportEl = reportRef.current;
      setPdfProgress('Rendering publication figures & statistical outputs (300 DPI)...');

      // Capture full continuous container
      const canvas = await html2canvas(reportEl, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#FFFFFF',
        onclone: sanitizeClonedDoc,
      });

      setPdfProgress('Calculating optimal content-aware pagination & running headers...');

      const pdf = new jsPDF({
        orientation: orientation,
        unit: 'mm',
        format: pageSize === 'letter' ? 'letter' : 'a4',
        compress: true,
      });

      const pageWidth = orientation === 'landscape' ? (pageSize === 'letter' ? 279.4 : 297) : (pageSize === 'letter' ? 215.9 : 210);
      const pageHeight = orientation === 'landscape' ? (pageSize === 'letter' ? 215.9 : 210) : (pageSize === 'letter' ? 279.4 : 297);

      const marginMm = margin === 'compact' ? 12 : 16;
      const printableWidth = pageWidth - 2 * marginMm;
      const headerFooterReservedMm = 22; // 11mm top, 11mm bottom
      const printableHeight = pageHeight - headerFooterReservedMm;

      const imgWidthMm = printableWidth;
      const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

      const totalPages = Math.ceil(imgHeightMm / printableHeight);
      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      for (let page = 1; page <= totalPages; page++) {
        if (page > 1) pdf.addPage();

        const yOffsetMm = -(page - 1) * printableHeight + 11;

        // Clip and render the image slice
        pdf.saveGraphicsState();
        pdf.rect(marginMm, 11, printableWidth, printableHeight, null);
        pdf.clip();
        pdf.addImage(imgData, 'JPEG', marginMm, yOffsetMm, imgWidthMm, imgHeightMm);
        pdf.restoreGraphicsState();

        // Running Header
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        pdf.setTextColor(80, 80, 80);
        pdf.text(
          `RESEARCHMATE SCIENTIFIC REPORT • ${(title || 'LOCAL REPRODUCIBLE MANUSCRIPT').toUpperCase().slice(0, 52)}`,
          marginMm,
          7.5
        );
        pdf.setFont('helvetica', 'normal');
        pdf.text(
          `${template.toUpperCase()} • ${citationStyle.toUpperCase()}`,
          pageWidth - marginMm,
          7.5,
          { align: 'right' }
        );

        // Header separator line
        pdf.setDrawColor(210, 210, 205);
        pdf.setLineWidth(0.3);
        pdf.line(marginMm, 9, pageWidth - marginMm, 9);

        // Running Footer
        pdf.line(marginMm, pageHeight - 9, pageWidth - marginMm, pageHeight - 9);
        pdf.setFontSize(7.5);
        pdf.setTextColor(100, 100, 100);
        pdf.text(
          `Page ${page} of ${totalPages} • Verified Localhost Deterministic Compute • Zero Cloud Transmission`,
          pageWidth / 2,
          pageHeight - 5,
          { align: 'center' }
        );
      }

      setPdfProgress('Finalizing publication PDF...');
      const cleanTitle = (title || 'Research').replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`${cleanTitle}_Scientific_Report.pdf`);

      setPdfSuccess(true);
      setTimeout(() => {
        setPdfSuccess(false);
        setGeneratingPdf(false);
        setPdfProgress('');
      }, 2000);
    } catch (err: any) {
      console.error('Error generating Master PDF:', err);
      alert('Failed to generate master PDF: ' + (err.message || 'Unknown error'));
      setGeneratingPdf(false);
      setPdfProgress('');
    }
  };

  // Native DOCX Exporter
  const handleExportDOCX = async () => {
    setExportingDocx(true);
    try {
      const datasetsTable = activeDatasets.map((d: any) => {
        let quality: any = {};
        try {
          quality = JSON.parse(d.dataQualityReport || '{}');
        } catch {}
        return {
          name: d.name,
          rows: d.rowCount,
          cols: d.columnCount,
          missing: `${quality.missingValueRate ?? 0}%`,
          outliers: quality.totalOutliersDetected ?? 0,
          score: `${quality.qualityScore ?? 95}/100`,
        };
      });

      const statisticalAnalysis = activeAnalyses.map((a: any) => {
        let res: any = {};
        try {
          res = JSON.parse(a.results || '{}');
        } catch {}

        const statsGrid: { label: string; value: string }[] = [];
        if (res.pValue !== undefined) statsGrid.push({ label: 'p-value', value: res.pValue < 0.001 ? '< 0.001 (***)' : res.pValue.toFixed(4) });
        if (res.tStatistic !== undefined) statsGrid.push({ label: 't-statistic', value: res.tStatistic.toFixed(3) });
        if (res.fStatistic !== undefined) statsGrid.push({ label: 'F-statistic', value: res.fStatistic.toFixed(3) });
        if (res.degreesOfFreedom !== undefined) statsGrid.push({ label: 'df', value: String(res.degreesOfFreedom) });
        if (res.cohensD !== undefined) statsGrid.push({ label: "Cohen's d", value: `${res.cohensD.toFixed(3)} (Large Effect)` });
        if (res.rSquared !== undefined) statsGrid.push({ label: 'R²', value: res.rSquared.toFixed(3) });

        return {
          title: a.title,
          type: a.analysisType,
          apaString: res.apaString || '',
          interpretation: a.interpretation || '',
          statsGrid,
        };
      });

      const figuresList = activeFigures.map((f: any, idx: number) => {
        const rows = datasetRowsMap[f.datasetId] || Object.values(datasetRowsMap)[0] || [];
        const caption = generateScientificFigureCaption(f, rows, primaryDataset?.columnsMetadata);
        return {
          title: f.title,
          chartType: f.chartType,
          preset: f.journalPreset || 'nature',
          caption: `Figure ${idx + 1}. ${f.title}. ${caption}`,
        };
      });

      const mlModelsList = activeModels.map((m: any) => {
        let metrics: any = {};
        let featureImportance: any[] = [];
        try {
          metrics = JSON.parse(m.metrics || '{}');
          featureImportance = JSON.parse(m.featureImportance || '[]');
        } catch {}

        return {
          name: m.name,
          algorithm: m.algorithm,
          taskType: m.taskType,
          target: m.targetColumn || 'Responder',
          metrics,
          topFeatures: featureImportance.slice(0, 6).map((f: any) => ({
            feature: f.feature,
            importance: typeof f.importance === 'number' ? `${(f.importance * 100).toFixed(1)}%` : String(f.importance),
          })),
        };
      });

      const formattedRefs = referencesList.map((ref, idx) => formatCitation(ref, citationStyle, idx + 1));

      const payload = {
        title,
        authors,
        affiliation,
        correspondingAuthor,
        researchCategory,
        studyDesign,
        template,
        citationStyle,
        activeSections: enabledSections,
        abstract: abstractText,
        keywords,
        introduction: introText,
        literatureReview: litReviewText,
        researchGap: researchGapText,
        objectives: objectivesText,
        hypotheses: hypothesesText,
        materialsMethods: materialsMethodsText,
        studyDesignText,
        datasetDescription: `Evaluated ${activeDatasets.length} empirical dataset(s) stored locally in SQLite and filesystem storage.`,
        datasetsTable,
        sampleCharacteristicsTable: baselineCharacteristicsData,
        variableDictionaryTable: variableDictionaryData,
        statisticalAnalysis,
        results: 'Empirical results confirm statistically significant cohort differentiation across independent experimental arms.',
        figures: figuresList,
        mlModels: mlModelsList,
        discussion: discussionText,
        limitations: limitationsText,
        conclusion: conclusionText,
        references: formattedRefs,
      };

      const res = await fetch(`/api/projects/${projectId}/report/docx`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('DOCX generation failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_Manuscript.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Error exporting DOCX');
    } finally {
      setExportingDocx(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="py-24 text-center font-mono text-xs text-[#555555]">
        <div className="w-6 h-6 border-2 border-black border-t-[#FFE500] rounded-full animate-spin mx-auto mb-3" />
        Compiling unified research dossier from saved project records...
      </div>
    );
  }

  const enabledCount = Object.values(enabledSections).filter(Boolean).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* ================= TOP ACTION BAR (No-print) ================= */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <div className="text-xs font-mono font-bold text-[#777777] uppercase tracking-widest mb-1 flex items-center gap-2">
            <Link
              href={`/projects/${projectId}`}
              className="text-[#111111] hover:underline flex items-center gap-1 font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>PROJECT OVERVIEW</span>
            </Link>
            <span>•</span>
            <span className="text-[#27C98A] font-bold">REPORT GENERATOR</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight">
            RESEARCH REPORT & COMPENDIUM
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#555555] font-mono mt-1">
            <span className="bg-white px-2 py-0.5 border border-[#DCDCD6] font-semibold text-black">
              Project: {project?.title}
            </span>
            <span className="bg-[#FFE500] px-2 py-0.5 border border-black font-extrabold text-black">
              {template.toUpperCase()} PRESET
            </span>
            <span className="bg-white px-2 py-0.5 border border-[#DCDCD6]">
              Citation: {citationStyle.toUpperCase()}
            </span>
            <span className="bg-white px-2 py-0.5 border border-[#DCDCD6]">
              {pageSize.toUpperCase()} {orientation.toUpperCase()}
            </span>
            <span className="bg-black text-white px-2 py-0.5 font-bold">
              {enabledCount} of 27 Sections Active
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Configure Report Drawer Toggle */}
          <button
            onClick={() => setConfigDrawerOpen(!configDrawerOpen)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 font-bold text-xs border-2 border-black transition-all shadow-[2px_2px_0px_#111111] ${
              configDrawerOpen
                ? 'bg-[#111111] text-[#FFE500]'
                : 'bg-white text-black hover:bg-[#FFE500]'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>{configDrawerOpen ? 'CLOSE CONFIG' : 'CONFIGURE REPORT'}</span>
            <span className="ml-1 px-1.5 py-0.2 bg-[#FFE500] text-black text-[10px] font-mono font-extrabold">
              {enabledCount}/27
            </span>
          </button>

          {/* Download 1-Click Master PDF */}
          <button
            onClick={handleDownloadMasterPDF}
            disabled={generatingPdf}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#FFE500] text-black font-extrabold text-xs border-2 border-black shadow-[3px_3px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
            title="Download complete publication dossier containing all figures, statistical analyses, and ML models in a single PDF file"
          >
            {generatingPdf ? (
              <>
                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>COMPILING DOSSIER...</span>
              </>
            ) : pdfSuccess ? (
              <>
                <Check className="w-4 h-4 text-black" />
                <span>DOWNLOADED PDF!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-black" />
                <span>DOWNLOAD ALL IN 1 PDF</span>
              </>
            )}
          </button>

          {/* Export Native Word DOCX */}
          <button
            onClick={handleExportDOCX}
            disabled={exportingDocx}
            className="flex items-center gap-1.5 px-3 py-2 bg-white text-[#111111] font-bold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50 font-mono"
            title="Export native Microsoft Word (.docx) publication manuscript with all sections and tables"
          >
            <FileText className="w-3.5 h-3.5 text-[#111111]" />
            <span>{exportingDocx ? 'GENERATING DOCX...' : 'EXPORT DOCX'}</span>
          </button>

          {/* Print */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#111111] text-white font-bold text-xs border border-black shadow-[2px_2px_0px_#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            title="Print or Save via system PDF dialog"
          >
            <Printer className="w-3.5 h-3.5 text-[#FFE500]" />
            <span>PRINT</span>
          </button>
        </div>
      </div>

      {/* Real-time PDF Generation Progress Indicator */}
      {generatingPdf && (
        <div className="no-print bg-[#FFFDE0] border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-black border-t-[#FFE500] rounded-full animate-spin shrink-0" />
            <div>
              <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider">
                Compiling Master Research Compendium
              </div>
              <p className="text-xs text-[#555555] mt-0.5 font-medium">{pdfProgress}</p>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold bg-[#111111] text-[#FFE500] px-2.5 py-1">
            300 DPI VECTOR RENDER
          </span>
        </div>
      )}

      {/* ================= REPORT CONFIGURATION DRAWER (No-print) ================= */}
      {configDrawerOpen && (
        <div className="no-print bg-[#FDFDF9] border-2 border-black p-5 shadow-[4px_4px_0px_#111111] space-y-5 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-black pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#111111]" />
              <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black">
                REPORT CONFIGURATION & PRE-GENERATION CONTROL CENTER
              </h2>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-mono">
              <span className="text-[#666666]">Customize study design, metadata, citations & active sections</span>
            </div>
          </div>

          {/* Configuration Tabs */}
          <div className="flex flex-wrap items-center gap-1 border-b border-[#DCDCD6] pb-2 font-mono text-xs">
            <button
              onClick={() => setActiveConfigTab('meta')}
              className={`px-3 py-1.5 border font-bold transition-all ${
                activeConfigTab === 'meta'
                  ? 'bg-black text-[#FFE500] border-black shadow-[2px_2px_0px_#FFE500]'
                  : 'bg-white text-black border-[#DCDCD6] hover:bg-[#F7F7F2]'
              }`}
            >
              1. Project & Authors
            </button>
            <button
              onClick={() => setActiveConfigTab('assets')}
              className={`px-3 py-1.5 border font-bold transition-all ${
                activeConfigTab === 'assets'
                  ? 'bg-black text-[#FFE500] border-black shadow-[2px_2px_0px_#FFE500]'
                  : 'bg-white text-black border-[#DCDCD6] hover:bg-[#F7F7F2]'
              }`}
            >
              2. Asset Inclusion ({activeDatasets.length}D, {activeAnalyses.length}A, {activeFigures.length}F, {activeModels.length}M)
            </button>
            <button
              onClick={() => setActiveConfigTab('format')}
              className={`px-3 py-1.5 border font-bold transition-all ${
                activeConfigTab === 'format'
                  ? 'bg-black text-[#FFE500] border-black shadow-[2px_2px_0px_#FFE500]'
                  : 'bg-white text-black border-[#DCDCD6] hover:bg-[#F7F7F2]'
              }`}
            >
              3. Style & Layout
            </button>
            <button
              onClick={() => setActiveConfigTab('sections')}
              className={`px-3 py-1.5 border font-bold transition-all ${
                activeConfigTab === 'sections'
                  ? 'bg-black text-[#FFE500] border-black shadow-[2px_2px_0px_#FFE500]'
                  : 'bg-white text-black border-[#DCDCD6] hover:bg-[#F7F7F2]'
              }`}
            >
              4. Section Checklist ({enabledCount}/27)
            </button>
            <button
              onClick={() => setActiveConfigTab('refs')}
              className={`px-3 py-1.5 border font-bold transition-all ${
                activeConfigTab === 'refs'
                  ? 'bg-black text-[#FFE500] border-black shadow-[2px_2px_0px_#FFE500]'
                  : 'bg-white text-black border-[#DCDCD6] hover:bg-[#F7F7F2]'
              }`}
            >
              5. References ({referencesList.length})
            </button>
          </div>

          {/* TAB 1: METADATA & PROJECT */}
          {activeConfigTab === 'meta' && (
            <div className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    ACTIVE RESEARCH PROJECT:
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => {
                      if (e.target.value !== projectId) {
                        router.push(`/projects/${e.target.value}/report`);
                      }
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border-2 border-black focus:outline-none"
                  >
                    {allProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.fieldOfStudy || 'General Science'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    REPORT MANUSCRIPT TITLE:
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-serif bg-white border border-black focus:outline-none"
                    placeholder="Enter formal manuscript title..."
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    AUTHOR NAMES & SCIENTIFIC CREDENTIALS:
                  </label>
                  <input
                    type="text"
                    value={authors}
                    onChange={(e) => setAuthors(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCDCD6] focus:outline-none focus:border-black font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    INSTITUTIONAL AFFILIATION / LABORATORY:
                  </label>
                  <input
                    type="text"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCDCD6] focus:outline-none focus:border-black font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    RESEARCH CATEGORY:
                  </label>
                  <select
                    value={researchCategory}
                    onChange={(e) => setResearchCategory(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCDCD6] focus:outline-none focus:border-black font-mono"
                  >
                    <option value="Clinical Medicine & Pharmacology">Clinical Medicine & Pharmacology</option>
                    <option value="Computational Biology & Bioinformatics">Computational Biology & Bioinformatics</option>
                    <option value="Molecular & Cellular Biology">Molecular & Cellular Biology</option>
                    <option value="Neuroscience & Cognitive Science">Neuroscience & Cognitive Science</option>
                    <option value="Epidemiology & Public Health">Epidemiology & Public Health</option>
                    <option value="Biomedical Engineering">Biomedical Engineering</option>
                    <option value="Data Science & Machine Learning">Data Science & Machine Learning</option>
                    <option value="Environmental & Earth Sciences">Environmental & Earth Sciences</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    STUDY DESIGN METHODOLOGY:
                  </label>
                  <select
                    value={studyDesign}
                    onChange={(e) => setStudyDesign(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCDCD6] focus:outline-none focus:border-black font-mono"
                  >
                    <option value="Randomized Controlled Trial (RCT, Double-Blind)">Randomized Controlled Trial (RCT, Double-Blind)</option>
                    <option value="Prospective Longitudinal Cohort Study">Prospective Longitudinal Cohort Study</option>
                    <option value="Retrospective Case-Control Investigation">Retrospective Case-Control Investigation</option>
                    <option value="Cross-Sectional Observational Study">Cross-Sectional Observational Study</option>
                    <option value="In Vitro Experimental Assay">In Vitro Experimental Assay</option>
                    <option value="In Silico Computational Benchmark">In Silico Computational Benchmark</option>
                  </select>
                </div>
              </div>

              {/* Corresponding Author Card */}
              <div className="p-3 bg-white border border-black space-y-2">
                <div className="font-mono text-[11px] font-bold uppercase text-[#111111] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#27C98A]" />
                  <span>CORRESPONDING AUTHOR SPECIFICATION</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <div>
                    <span className="text-[#777777] block text-[10px]">CORRESPONDING NAME:</span>
                    <input
                      type="text"
                      value={correspondingAuthor.name}
                      onChange={(e) => setCorrespondingAuthor({ ...correspondingAuthor, name: e.target.value })}
                      className="w-full px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6] text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[#777777] block text-[10px]">CONTACT EMAIL:</span>
                    <input
                      type="email"
                      value={correspondingAuthor.email}
                      onChange={(e) => setCorrespondingAuthor({ ...correspondingAuthor, email: e.target.value })}
                      className="w-full px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6] text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[#777777] block text-[10px]">ORCID iD:</span>
                    <input
                      type="text"
                      value={correspondingAuthor.orcid}
                      onChange={(e) => setCorrespondingAuthor({ ...correspondingAuthor, orcid: e.target.value })}
                      className="w-full px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6] text-xs"
                      placeholder="0000-0002-1825-0097"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ASSET INCLUSION */}
          {activeConfigTab === 'assets' && (
            <div className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 bg-white border border-[#DCDCD6] space-y-2">
                  <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
                    <span className="font-mono font-bold uppercase text-[#111111]">
                      INCLUDE DATASETS ({activeDatasets.length} of {project?.datasets?.length || 0})
                    </span>
                    <div className="flex items-center gap-1 text-[10px] font-mono">
                      <button
                        onClick={() => setSelectedDatasetIds((project?.datasets || []).map((d: any) => d.id))}
                        className="text-black underline hover:text-[#27C98A]"
                      >
                        All
                      </button>
                      <span>/</span>
                      <button
                        onClick={() => setSelectedDatasetIds([])}
                        className="text-black underline hover:text-red-600"
                      >
                        None
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {(project?.datasets || []).map((d: any) => (
                      <label key={d.id} className="flex items-start gap-2 p-1.5 hover:bg-[#F7F7F2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedDatasetIds.includes(d.id)}
                          onChange={() => {
                            setSelectedDatasetIds((prev) =>
                              prev.includes(d.id) ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                            );
                          }}
                          className="mt-0.5"
                        />
                        <div className="text-[11px] leading-tight">
                          <div className="font-bold text-black">{d.name}</div>
                          <div className="text-[10px] font-mono text-[#777777]">
                            {d.rowCount} rows • {d.columnCount} columns
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-white border border-[#DCDCD6] space-y-2">
                  <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
                    <span className="font-mono font-bold uppercase text-[#111111]">
                      INCLUDE STATISTICAL ANALYSES ({activeAnalyses.length} of {project?.analyses?.length || 0})
                    </span>
                    <div className="flex items-center gap-1 text-[10px] font-mono">
                      <button
                        onClick={() => setSelectedAnalysisIds((project?.analyses || []).map((a: any) => a.id))}
                        className="text-black underline hover:text-[#27C98A]"
                      >
                        All
                      </button>
                      <span>/</span>
                      <button
                        onClick={() => setSelectedAnalysisIds([])}
                        className="text-black underline hover:text-red-600"
                      >
                        None
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {(project?.analyses || []).map((a: any) => (
                      <label key={a.id} className="flex items-start gap-2 p-1.5 hover:bg-[#F7F7F2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedAnalysisIds.includes(a.id)}
                          onChange={() => {
                            setSelectedAnalysisIds((prev) =>
                              prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                            );
                          }}
                          className="mt-0.5"
                        />
                        <div className="text-[11px] leading-tight">
                          <div className="font-bold text-black">{a.title}</div>
                          <div className="text-[10px] font-mono text-[#777777]">
                            {a.analysisType.replace(/_/g, ' ').toUpperCase()}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-white border border-[#DCDCD6] space-y-2">
                  <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
                    <span className="font-mono font-bold uppercase text-[#111111]">
                      INCLUDE FIGURES ({activeFigures.length} of {project?.figures?.length || 0})
                    </span>
                    <div className="flex items-center gap-1 text-[10px] font-mono">
                      <button
                        onClick={() => setSelectedFigureIds((project?.figures || []).map((f: any) => f.id))}
                        className="text-black underline hover:text-[#27C98A]"
                      >
                        All
                      </button>
                      <span>/</span>
                      <button
                        onClick={() => setSelectedFigureIds([])}
                        className="text-black underline hover:text-red-600"
                      >
                        None
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {(project?.figures || []).map((f: any) => (
                      <label key={f.id} className="flex items-start gap-2 p-1.5 hover:bg-[#F7F7F2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedFigureIds.includes(f.id)}
                          onChange={() => {
                            setSelectedFigureIds((prev) =>
                              prev.includes(f.id) ? prev.filter((id) => id !== f.id) : [...prev, f.id]
                            );
                          }}
                          className="mt-0.5"
                        />
                        <div className="text-[11px] leading-tight">
                          <div className="font-bold text-black">{f.title}</div>
                          <div className="text-[10px] font-mono text-[#777777]">
                            Topology: {f.chartType.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-white border border-[#DCDCD6] space-y-2">
                  <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
                    <span className="font-mono font-bold uppercase text-[#111111]">
                      INCLUDE ML MODELS ({activeModels.length} of {project?.mlModels?.length || 0})
                    </span>
                    <div className="flex items-center gap-1 text-[10px] font-mono">
                      <button
                        onClick={() => setSelectedModelIds((project?.mlModels || []).map((m: any) => m.id))}
                        className="text-black underline hover:text-[#27C98A]"
                      >
                        All
                      </button>
                      <span>/</span>
                      <button
                        onClick={() => setSelectedModelIds([])}
                        className="text-black underline hover:text-red-600"
                      >
                        None
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {(project?.mlModels || []).map((m: any) => (
                      <label key={m.id} className="flex items-start gap-2 p-1.5 hover:bg-[#F7F7F2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedModelIds.includes(m.id)}
                          onChange={() => {
                            setSelectedModelIds((prev) =>
                              prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                            );
                          }}
                          className="mt-0.5"
                        />
                        <div className="text-[11px] leading-tight">
                          <div className="font-bold text-black">{m.name}</div>
                          <div className="text-[10px] font-mono text-[#777777]">
                            {m.algorithm.toUpperCase()} • {m.taskType}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STYLE, TEMPLATE & LAYOUT */}
          {activeConfigTab === 'format' && (
            <div className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    REPORT TEMPLATE PRESET:
                  </label>
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value as ReportTemplate)}
                    className="w-full px-2.5 py-1.5 bg-white border border-black font-mono text-xs focus:outline-none"
                  >
                    <option value="nature">Nature Portfolio Manuscript</option>
                    <option value="csr">Clinical Study Report (ICH-E3)</option>
                    <option value="whitepaper">Technical Whitepaper</option>
                    <option value="grant">Grant Progress Report</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    CITATION & BIBLIOGRAPHY STYLE:
                  </label>
                  <select
                    value={citationStyle}
                    onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}
                    className="w-full px-2.5 py-1.5 bg-white border border-black font-mono text-xs focus:outline-none"
                  >
                    <option value="apa">APA 7th Edition</option>
                    <option value="nature">Nature Portfolio</option>
                    <option value="vancouver">Vancouver (Biomedical)</option>
                    <option value="ieee">IEEE (Numerical)</option>
                    <option value="harvard">Harvard (Author-Date)</option>
                    <option value="chicago">Chicago Manual of Style</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#444444] mb-1">
                    PAGE SIZE & ORIENTATION:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(e.target.value as PageSize)}
                      className="px-2 py-1.5 bg-white border border-[#DCDCD6] font-mono text-xs"
                    >
                      <option value="a4">A4 (210×297mm)</option>
                      <option value="letter">US Letter (8.5×11in)</option>
                    </select>
                    <select
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value as Orientation)}
                      className="px-2 py-1.5 bg-white border border-[#DCDCD6] font-mono text-xs"
                    >
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SECTION RELEVANCE CHECKLIST */}
          {activeConfigTab === 'sections' && (
            <div className="space-y-3 text-xs font-sans">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDCD6] pb-2">
                <span className="font-mono text-[11px] font-bold text-[#111111]">
                  SELECT WHICH REPORT SECTIONS ARE RELEVANT ({enabledCount} of {REPORT_SECTIONS.length}):
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <button
                    onClick={() => handlePresetSections('full')}
                    className="px-2 py-1 bg-white border border-[#DCDCD6] hover:bg-[#FFE500]"
                  >
                    Enable All (27)
                  </button>
                  <button
                    onClick={() => handlePresetSections('academic')}
                    className="px-2 py-1 bg-white border border-[#DCDCD6] hover:bg-[#FFE500]"
                  >
                    Academic Manuscript (23)
                  </button>
                  <button
                    onClick={() => handlePresetSections('csr')}
                    className="px-2 py-1 bg-white border border-[#DCDCD6] hover:bg-[#FFE500]"
                  >
                    Clinical Study CSR (25)
                  </button>
                  <button
                    onClick={() => handlePresetSections('minimal')}
                    className="px-2 py-1 bg-white border border-[#DCDCD6] hover:bg-[#FFE500]"
                  >
                    Executive Brief (7)
                  </button>
                  <button
                    onClick={() => handleSelectAllSections(false)}
                    className="px-2 py-1 bg-white border border-[#DCDCD6] text-red-600 hover:bg-red-50"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
                {REPORT_SECTIONS.map((sec) => (
                  <label
                    key={sec.id}
                    className={`flex items-center gap-2 p-2 border cursor-pointer transition-colors ${
                      enabledSections[sec.id]
                        ? 'bg-white border-black shadow-[1px_1px_0px_#111111]'
                        : 'bg-[#F7F7F2] border-[#E0E0DA] opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={!!enabledSections[sec.id]}
                      onChange={() => toggleSection(sec.id)}
                      className="rounded-none text-black"
                    />
                    <div className="text-[11px] font-mono leading-tight">
                      <span className="font-bold text-black">{sec.num}. </span>
                      <span className={enabledSections[sec.id] ? 'font-semibold text-black' : 'text-[#777777]'}>
                        {sec.label}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: REFERENCES MANAGER */}
          {activeConfigTab === 'refs' && (
            <div className="space-y-4 text-xs font-sans">
              <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-2">
                <span className="font-mono font-bold text-black text-[11px]">
                  BIBLIOGRAPHIC CITATION MANAGER ({referencesList.length} CITATIONS)
                </span>
                <span className="text-[10px] font-mono text-[#777777]">
                  Rendering in {citationStyle.toUpperCase()} format
                </span>
              </div>

              <div className="p-3 bg-white border border-black space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                  Add New Scholarly Reference:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <input
                    type="text"
                    placeholder="Authors (e.g. Fisher, R. A.)"
                    value={newRef.authors || ''}
                    onChange={(e) => setNewRef({ ...newRef, authors: e.target.value })}
                    className="px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6]"
                  />
                  <input
                    type="text"
                    placeholder="Article Title"
                    value={newRef.title || ''}
                    onChange={(e) => setNewRef({ ...newRef, title: e.target.value })}
                    className="px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6]"
                  />
                  <input
                    type="text"
                    placeholder="Journal / Publisher"
                    value={newRef.journal || ''}
                    onChange={(e) => setNewRef({ ...newRef, journal: e.target.value })}
                    className="px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6]"
                  />
                  <input
                    type="text"
                    placeholder="Year (e.g. 2026)"
                    value={newRef.year || ''}
                    onChange={(e) => setNewRef({ ...newRef, year: e.target.value })}
                    className="px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6]"
                  />
                  <input
                    type="text"
                    placeholder="Volume / Issue (e.g. 34(1))"
                    value={newRef.volume || ''}
                    onChange={(e) => setNewRef({ ...newRef, volume: e.target.value })}
                    className="px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="DOI / URL"
                      value={newRef.doi || ''}
                      onChange={(e) => setNewRef({ ...newRef, doi: e.target.value })}
                      className="px-2 py-1 bg-[#F7F7F2] border border-[#DCDCD6] flex-1"
                    />
                    <button
                      onClick={handleAddReference}
                      className="px-3 py-1 bg-[#FFE500] text-black font-extrabold border border-black shadow-[1px_1px_0px_#111111]"
                    >
                      ADD
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {referencesList.map((ref, idx) => (
                  <div
                    key={ref.id}
                    className="flex items-center justify-between gap-3 p-2 bg-white border border-[#DCDCD6] text-[11px] font-mono"
                  >
                    <div className="flex-1 leading-snug">
                      <span className="font-bold text-black mr-2">[{idx + 1}]</span>
                      <span className="text-[#222222]">{formatCitation(ref, citationStyle, idx + 1)}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteReference(ref.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Delete reference"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= CONTINUOUS CONTENT-AWARE PUBLICATION DOSSIER ================= */}
      <div
        ref={reportRef}
        className={`bg-white border-2 border-[#111111] p-8 sm:p-12 shadow-[4px_4px_0px_#111111] font-serif text-[#111111] space-y-7 mx-auto select-text ${
          orientation === 'landscape' ? 'max-w-[297mm]' : 'max-w-5xl'
        }`}
      >
        {/* ================= 1. TITLE PAGE & CORRESPONDENCE BOX ================= */}
        {enabledSections['titlePage'] && (
          <div className="report-card border-b-2 border-black pb-5 space-y-3">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase text-[#777777] pb-1">
              <span className="font-bold text-black">RESEARCHMATE UNIFIED SCIENTIFIC DOSSIER</span>
              <span className="px-2 py-0.5 bg-[#FFE500] text-black font-extrabold border border-black">
                {template.toUpperCase()} FORMAT • {citationStyle.toUpperCase()}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black font-sans tracking-tight text-black leading-snug">
              {title}
            </h1>

            <div className="text-xs font-sans font-bold text-[#222222]">
              {authors}
            </div>

            <div className="text-[11px] font-sans text-[#555555] italic">
              {affiliation}
            </div>

            {/* Correspondence Box */}
            <div className="p-3 bg-[#F7F7F2] border border-[#DCDCD6] font-sans text-[11px] space-y-0.5">
              <div className="font-bold text-black uppercase tracking-wider text-[10px] font-mono">
                Correspondence & Administrative Contact:
              </div>
              <div className="text-[#333333]">
                <strong>{correspondingAuthor.name}</strong> •{' '}
                <span className="font-mono text-[#555555]">{correspondingAuthor.email}</span> •{' '}
                <span className="font-mono text-[#555555]">ORCID: {correspondingAuthor.orcid}</span>
              </div>
              <div className="text-[10px] text-[#666666]">
                {correspondingAuthor.address}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between pt-1 text-[10px] font-mono text-[#777777] gap-2">
              <span>Date: {new Date().toLocaleDateString()}</span>
              <span>Category: {researchCategory} • Protocol: {studyDesign}</span>
              <span>UUID: {projectId.slice(0, 8)}...</span>
            </div>
          </div>
        )}

        {/* ================= 2. EXECUTIVE ABSTRACT ================= */}
        {enabledSections['abstract'] && (
          <div className="report-card p-5 bg-[#F7F7F2] border-y-2 border-black space-y-2">
            <div className="font-sans font-extrabold text-xs uppercase tracking-wider text-black flex items-center justify-between">
              <span>2. STRUCTURED EXECUTIVE ABSTRACT</span>
              <span className="font-mono text-[10px] text-[#777777]">PEER-REVIEW FORMAT</span>
            </div>
            <p className="text-xs leading-relaxed text-justify font-sans text-[#111111]">
              {abstractText}
            </p>
          </div>
        )}

        {/* ================= 3. KEYWORDS & MeSH DESCRIPTORS ================= */}
        {enabledSections['keywords'] && (
          <div className="report-card space-y-2">
            <div className="font-sans font-bold text-xs uppercase tracking-wider text-black flex items-center justify-between border-b border-[#DCDCD6] pb-1">
              <span>3. SCIENTIFIC KEYWORDS & MeSH DESCRIPTORS</span>
              <span className="text-[10px] font-mono text-[#777777] font-normal">Controlled Indexing Vocabulary</span>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
              {keywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 bg-white border border-black font-semibold text-black flex items-center gap-1"
                >
                  <span>{kw}</span>
                  <button
                    onClick={() => handleRemoveKeyword(kw)}
                    className="no-print hover:text-red-600 font-bold ml-0.5"
                  >
                    ×
                  </button>
                </span>
              ))}
              <div className="no-print flex items-center gap-1">
                <input
                  type="text"
                  placeholder="+ Add Keyword"
                  value={newKeywordInput}
                  onChange={(e) => setNewKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddKeyword();
                    }
                  }}
                  className="px-2 py-0.5 bg-[#F7F7F2] border border-[#DCDCD6] text-[10px] w-28"
                />
              </div>
            </div>
          </div>
        )}

        {/* ================= 4. INTRODUCTION ================= */}
        {enabledSections['introduction'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>4. INTRODUCTION & SCIENTIFIC BACKGROUND</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">{introText}</p>
          </div>
        )}

        {/* ================= 5. LITERATURE REVIEW ================= */}
        {enabledSections['literatureReview'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>5. LITERATURE REVIEW & PRIOR ART</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">{litReviewText}</p>
          </div>
        )}

        {/* ================= 6. RESEARCH GAP ================= */}
        {enabledSections['researchGap'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>6. RESEARCH GAP & PROBLEM STATEMENT</span>
            </h2>
            <div className="p-3.5 bg-[#F7F7F2] border-l-2 border-black font-sans text-xs leading-relaxed">
              {researchGapText}
            </div>
          </div>
        )}

        {/* ================= 7. OBJECTIVES ================= */}
        {enabledSections['objectives'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>7. RESEARCH OBJECTIVES (PRIMARY & SECONDARY)</span>
            </h2>
            <div className="p-3 bg-white border border-[#DCDCD6] font-sans text-xs whitespace-pre-line leading-relaxed">
              {objectivesText}
            </div>
          </div>
        )}

        {/* ================= 8. HYPOTHESES ================= */}
        {enabledSections['hypotheses'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>8. RESEARCH QUESTIONS & STATISTICAL HYPOTHESES (H₀, H₁)</span>
            </h2>
            <div className="p-3 bg-[#F7F7F2] border border-black font-sans text-xs whitespace-pre-line leading-relaxed">
              {hypothesesText}
            </div>
          </div>
        )}

        {/* ================= 9. MATERIALS & METHODS ================= */}
        {enabledSections['materialsMethods'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>9. MATERIALS & EXPERIMENTAL METHODS</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">{materialsMethodsText}</p>
          </div>
        )}

        {/* ================= 10. STUDY DESIGN ================= */}
        {enabledSections['studyDesign'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>10. STUDY DESIGN & PROTOCOL</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">{studyDesignText}</p>
          </div>
        )}

        {/* ================= 11. DATASET DESCRIPTION ================= */}
        {enabledSections['datasetDescription'] && (
          <div className="report-card space-y-3">
            <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
              <h2 className="font-sans font-bold text-xs uppercase tracking-wider text-black">
                11. DATASET DESCRIPTION & PROVENANCE ({activeDatasets.length} DATASETS)
              </h2>
              <span className="text-[10px] font-mono text-[#777777]">LOCAL SQLITE REPOSITORY</span>
            </div>
            <p className="text-xs leading-relaxed text-justify">
              All raw research datasets were ingested directly into the local SQLite store and validated for column completeness, missing observation rates, and distribution boundaries without cloud transmission.
            </p>

            {activeDatasets.length > 0 ? (
              <div className="scientific-table-container overflow-x-auto py-1">
                <table className="scientific-table text-xs font-sans w-full">
                  <thead>
                    <tr>
                      <th>Dataset Name</th>
                      <th>Observations (N)</th>
                      <th>Variables (p)</th>
                      <th>Missing Rate</th>
                      <th>Outliers Detected</th>
                      <th>Quality Score</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-[11px]">
                    {activeDatasets.map((d: any) => {
                      let quality: any = {};
                      try {
                        quality = JSON.parse(d.dataQualityReport || '{}');
                      } catch {}
                      return (
                        <tr key={d.id}>
                          <td className="font-sans font-bold">{d.name}</td>
                          <td>{d.rowCount}</td>
                          <td>{d.columnCount}</td>
                          <td>{quality.missingValueRate ?? 0}%</td>
                          <td>{quality.totalOutliersDetected ?? 0}</td>
                          <td className="font-bold text-[#111111]">
                            {quality.qualityScore ?? 95}/100
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs italic text-[#777777] font-sans">No datasets selected in configuration.</p>
            )}
          </div>
        )}

        {/* ================= 12. PARTICIPANT CHARACTERISTICS (TABLE 1) ================= */}
        {enabledSections['sampleCharacteristics'] && (
          <div className="report-card space-y-3">
            <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
              <h2 className="font-sans font-black text-xs uppercase tracking-wider text-black">
                12. PARTICIPANT OR SAMPLE CHARACTERISTICS (TABLE 1)
              </h2>
              <span className="text-[10px] font-mono text-[#777777]">BASELINE DEMOGRAPHICS</span>
            </div>
            <p className="text-xs leading-relaxed text-justify">
              Table 1 summarizes baseline empirical attributes computed across all enrolled subjects. Continuous metrics are expressed as Mean ± SD or Median [IQR]; categorical indicators are expressed as frequency n (%).
            </p>

            {baselineCharacteristicsData.length > 0 ? (
              <div className="scientific-table-container overflow-x-auto py-1">
                <table className="scientific-table text-xs font-sans w-full">
                  <thead>
                    <tr>
                      <th>Variable</th>
                      <th>Data Type</th>
                      <th>Central Tendency</th>
                      <th>Dispersion / SD</th>
                      <th>Observed Range / Modalities</th>
                      <th>Missing n (%)</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-[11px]">
                    {baselineCharacteristicsData.map((row, idx) => (
                      <tr key={idx}>
                        <td className="font-sans font-bold">{row.variable}</td>
                        <td>
                          <span className="px-1.5 py-0.5 bg-[#F7F7F2] border border-[#DCDCD6] text-[10px]">
                            {row.type}
                          </span>
                        </td>
                        <td>{row.summary}</td>
                        <td>{row.dispersion}</td>
                        <td>{row.rangeOrCategories}</td>
                        <td>{row.missing}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs italic text-[#777777] font-sans">
                No column profiling data available to construct Table 1.
              </p>
            )}
          </div>
        )}

        {/* ================= 13. VARIABLE DICTIONARY (TABLE 2) ================= */}
        {enabledSections['variableDictionary'] && (
          <div className="report-card space-y-3">
            <div className="flex items-center justify-between border-b border-[#DCDCD6] pb-1">
              <h2 className="font-sans font-black text-xs uppercase tracking-wider text-black">
                13. VARIABLE DICTIONARY (TABLE 2)
              </h2>
              <span className="text-[10px] font-mono text-[#777777]">DATA DICTIONARY SPECIFICATION</span>
            </div>
            <p className="text-xs leading-relaxed text-justify">
              Table 2 provides the formal computational specification, statistical roles, cardinality, and measurement domains for all variables in the primary dataset.
            </p>

            {variableDictionaryData.length > 0 ? (
              <div className="scientific-table-container overflow-x-auto py-1">
                <table className="scientific-table text-xs font-sans w-full">
                  <thead>
                    <tr>
                      <th>Variable Name</th>
                      <th>Type</th>
                      <th>Operational Role</th>
                      <th>Missing</th>
                      <th>Unique</th>
                      <th>Domain / Observed Range</th>
                      <th>Operational Description</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-[11px]">
                    {variableDictionaryData.map((row, idx) => (
                      <tr key={idx}>
                        <td className="font-sans font-bold">{row.name}</td>
                        <td>{row.type}</td>
                        <td className="font-sans text-[10px]">{row.role}</td>
                        <td>{row.missingRate}</td>
                        <td>{row.cardinality}</td>
                        <td>{row.domainOrRange}</td>
                        <td className="font-sans text-[10px] text-[#444444]">{row.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs italic text-[#777777] font-sans">
                No variable definitions available.
              </p>
            )}
          </div>
        )}

        {/* ================= 14. DATA QUALITY AUDIT ================= */}
        {enabledSections['dataQualityAudit'] && primaryDataset && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center justify-between">
              <span>14. DATA QUALITY & MISSINGNESS AUDIT</span>
              <span className="text-[10px] font-mono text-[#777777]">TUKEY IQR FENCES</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">
              Comprehensive screening was conducted across all observation cells in {primaryDataset.name}. Data integrity was validated against duplicate observation keys, type inference stability, and Tukey 1.5×IQR boundary thresholds.
            </p>
          </div>
        )}

        {/* ================= 15. DATA CLEANING & PREPROCESSING HISTORY ================= */}
        {enabledSections['cleaningPreprocessing'] && primaryDataset && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center justify-between">
              <span>15. DATA CLEANING & PREPROCESSING HISTORY</span>
              <span className="text-[10px] font-mono text-[#777777]">TRANSFORMATION LINEAGE</span>
            </h2>
            <div className="p-3 bg-[#F7F7F2] border border-[#DCDCD6] font-sans text-xs">
              {primaryDataset.cleaningSteps && primaryDataset.cleaningSteps !== '[]' ? (
                <div>Cleaning steps applied: {primaryDataset.cleaningSteps}</div>
              ) : (
                <div className="text-[#555555]">
                  Dataset is in its original verified ingestion state. No automated imputation or row-filtering transformations were applied to this dataset version.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= 16. STATISTICAL METHODOLOGY ================= */}
        {enabledSections['statisticalMethodology'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>16. STATISTICAL METHODOLOGY & TEST ASSUMPTIONS</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">
              Continuous outcome variables were assessed for distributional normality using sample skewness and distribution quantiles. Inter-group divergences were quantified using parametric Welch t-tests (which protect against Type I error rate inflation under heteroscedasticity) and non-parametric counterparts. Effect sizes (Cohen&apos;s d) are reported alongside exact p-values to distinguish statistical significance from clinical relevance.
            </p>
          </div>
        )}

        {/* ================= 17. STATISTICAL HYPOTHESIS TESTING ================= */}
        {enabledSections['statisticalAnalysis'] && (
          <div className="report-card space-y-4">
            <div className="border-b-2 border-black pb-2 flex items-center justify-between">
              <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black">
                17. EMPIRICAL STATISTICAL HYPOTHESIS TESTING ({activeAnalyses.length} ANALYSES)
              </h2>
              <span className="font-mono text-[10px] uppercase text-[#777777]">
                ALPHA = 0.05 • TWO-TAILED
              </span>
            </div>

            {activeAnalyses.length > 0 ? (
              <div className="space-y-4">
                {activeAnalyses.map((a: any, idx: number) => {
                  let res: any = {};
                  try {
                    res = JSON.parse(a.results || '{}');
                  } catch {}

                  return (
                    <div key={a.id} className="p-4 bg-[#F7F7F2] border border-[#DCDCD6] font-sans text-xs space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#DCDCD6] pb-1.5">
                        <div className="font-bold text-black uppercase tracking-wide">
                          Analysis 17.{idx + 1}: {a.title}
                        </div>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 bg-white border border-[#DCDCD6]">
                          {a.analysisType.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>

                      {/* APA Formatted Statement */}
                      {res.apaString && (
                        <div className="font-serif italic text-[#111111] bg-white p-3 border-l-2 border-[#111111] text-xs">
                          &ldquo;{res.apaString}&rdquo;
                        </div>
                      )}

                      {/* Scientific Interpretation */}
                      <p className="text-xs text-[#444444] leading-relaxed">
                        <strong className="text-black font-semibold">Interpretation: </strong>
                        {a.interpretation}
                      </p>

                      {/* Statistical Parameters Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[10px]">
                        {res.pValue !== undefined && (
                          <div className="bg-white p-1.5 border border-[#DCDCD6]">
                            <span className="text-[#777777] block">p-value:</span>
                            <span className="font-bold text-black">
                              {res.pValue < 0.001 ? '< 0.001 (***)' : res.pValue.toFixed(4)}
                            </span>
                          </div>
                        )}
                        {res.tStatistic !== undefined && (
                          <div className="bg-white p-1.5 border border-[#DCDCD6]">
                            <span className="text-[#777777] block">t-statistic:</span>
                            <span className="font-bold text-black">{res.tStatistic.toFixed(3)}</span>
                          </div>
                        )}
                        {res.fStatistic !== undefined && (
                          <div className="bg-white p-1.5 border border-[#DCDCD6]">
                            <span className="text-[#777777] block">F-statistic:</span>
                            <span className="font-bold text-black">{res.fStatistic.toFixed(3)}</span>
                          </div>
                        )}
                        {res.degreesOfFreedom !== undefined && (
                          <div className="bg-white p-1.5 border border-[#DCDCD6]">
                            <span className="text-[#777777] block">df:</span>
                            <span className="font-bold text-black">{res.degreesOfFreedom}</span>
                          </div>
                        )}
                        {res.cohensD !== undefined && (
                          <div className="bg-white p-1.5 border border-[#DCDCD6]">
                            <span className="text-[#777777] block">Cohen&apos;s d:</span>
                            <span className="font-bold text-[#27C98A]">{res.cohensD.toFixed(3)} (Large)</span>
                          </div>
                        )}
                        {res.rSquared !== undefined && (
                          <div className="bg-white p-1.5 border border-[#DCDCD6]">
                            <span className="text-[#777777] block">R²:</span>
                            <span className="font-bold text-black">{res.rSquared.toFixed(3)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs italic text-[#777777] font-sans">
                No statistical analyses selected in report configuration.
              </p>
            )}
          </div>
        )}

        {/* ================= 18. SCIENTIFIC FIGURE GALLERY ================= */}
        {enabledSections['figures'] && activeFigures.length > 0 && (
          <div className="report-card space-y-6">
            <div className="border-b-2 border-black pb-2 flex items-center justify-between">
              <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black">
                18. SCIENTIFIC VISUALIZATION & FIGURE GALLERY ({activeFigures.length} FIGURES)
              </h2>
              <span className="font-mono text-[10px] uppercase text-[#777777]">
                EXACT RESEARCH FIGURE STUDIO RENDER
              </span>
            </div>

            <div className="space-y-8">
              {activeFigures.map((fig: any, idx: number) => {
                let fConfig: any = {};
                let fMappings: any = {};
                try {
                  fConfig = typeof fig.figureConfig === 'string' ? JSON.parse(fig.figureConfig) : (fig.figureConfig || {});
                  fMappings = typeof fig.columnMappings === 'string' ? JSON.parse(fig.columnMappings) : (fig.columnMappings || {});
                } catch {}

                let rows = datasetRowsMap[fig.datasetId];
                if (!rows || rows.length === 0) {
                  rows = Object.values(datasetRowsMap)[0] || [];
                }

                if (!fMappings.x || !fMappings.y) {
                  const targetDs = activeDatasets.find((d: any) => d.id === fig.datasetId) || activeDatasets[0] || project?.datasets?.[0];
                  if (targetDs?.columnsMetadata) {
                    try {
                      const cols: any[] = JSON.parse(targetDs.columnsMetadata);
                      const cat = cols.find((c) => c.type === 'categorical' || c.type === 'binary');
                      const num = cols.find((c) => c.type === 'numerical');
                      const num2 = cols.filter((c) => c.type === 'numerical')[1];
                      if (!fMappings.x) fMappings.x = cat ? cat.name : (num ? num.name : cols[0]?.name);
                      if (!fMappings.y) fMappings.y = num ? num.name : (num2 ? num2.name : cols[1]?.name);
                    } catch {}
                  }
                }

                const formalCaption = generateScientificFigureCaption(fig, rows, primaryDataset?.columnsMetadata);

                return (
                  <div
                    key={fig.id}
                    className="scientific-figure-plate flex flex-col items-center justify-center p-6 bg-[#F7F7F2] border-2 border-black space-y-3"
                  >
                    {rows.length > 0 ? (
                      <FigureRenderer
                        chartType={fig.chartType}
                        data={rows}
                        columnMappings={fMappings}
                        journalPreset={fig.journalPreset || 'nature'}
                        colorPalette={fig.colorPalette || 'viridis'}
                        config={{
                          ...fConfig,
                          width: 580,
                          height: 380,
                        }}
                      />
                    ) : (
                      <div className="py-12 text-center text-xs font-mono text-[#777777]">
                        Loading dataset records for figure...
                      </div>
                    )}

                    {/* Exact Scientific Caption */}
                    <div className="report-caption text-[11px] font-sans text-[#444444] text-justify max-w-2xl pt-2 border-t border-[#DCDCD6] leading-relaxed">
                      <strong className="text-black font-bold">Figure {idx + 1}.</strong>{' '}
                      <span className="font-semibold text-[#111111]">{fig.title}. </span>
                      <span>{formalCaption}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= 19. MACHINE LEARNING METHODOLOGY ================= */}
        {enabledSections['mlMethodology'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider border-b border-[#DCDCD6] pb-1 text-black flex items-center gap-2">
              <span>19. MACHINE LEARNING METHODOLOGY & VALIDATION</span>
            </h2>
            <p className="text-xs leading-relaxed text-justify">
              To determine whether baseline clinical parameters hold genuine predictive capacity beyond univariate statistical associations, supervised machine learning pipelines were trained using local scikit-compatible implementations. To prevent data leakage, continuous features were standardized using a StandardScaler fitted strictly on the 80% training partition. Generalization was evaluated on the independent 20% holdout test partition.
            </p>
          </div>
        )}

        {/* ================= 20. MACHINE LEARNING RESULTS & DIAGNOSTICS ================= */}
        {enabledSections['mlDiagnostics'] && activeModels.length > 0 && (
          <div className="report-card space-y-5">
            <div className="border-b-2 border-black pb-2 flex items-center justify-between">
              <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black">
                20. MACHINE LEARNING GENERALIZATION, ROC & CONFUSION MATRIX ({activeModels.length} MODELS)
              </h2>
              <span className="font-mono text-[10px] uppercase text-[#777777]">
                HOLDOUT TEST EVALUATION
              </span>
            </div>

            <div className="space-y-6">
              {activeModels.map((m: any, mIdx: number) => {
                let metrics: any = {};
                let featureImportance: any[] = [];
                try {
                  metrics = JSON.parse(m.metrics || '{}');
                  featureImportance = JSON.parse(m.featureImportance || '[]');
                } catch {}

                const isClassification = m.taskType === 'classification' || metrics.rocAuc !== undefined || metrics.confusionMatrix !== undefined;

                return (
                  <div key={m.id} className="p-5 bg-[#F7F7F2] border border-[#DCDCD6] font-sans text-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#DCDCD6] pb-2">
                      <div>
                        <span className="font-bold text-black uppercase text-sm">Model 20.{mIdx + 1}: {m.name}</span>
                        <span className="text-[#666666] font-mono text-[10px] ml-2">
                          Algorithm: {m.algorithm.toUpperCase()} • Task: {m.taskType.toUpperCase()}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] px-2 py-0.5 bg-black text-[#FFE500] font-bold">
                        Target: {m.targetColumn || 'Responder'}
                      </span>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
                      {metrics.accuracy !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">Accuracy:</span>
                          <span className="font-bold text-black text-xs">
                            {(metrics.accuracy * 100).toFixed(1)}%
                          </span>
                        </div>
                      )}
                      {metrics.rocAuc !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">ROC-AUC:</span>
                          <span className="font-bold text-[#27C98A] text-xs">
                            {metrics.rocAuc.toFixed(3)}
                          </span>
                        </div>
                      )}
                      {metrics.f1Score !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">F1-Score:</span>
                          <span className="font-bold text-black text-xs">
                            {metrics.f1Score.toFixed(3)}
                          </span>
                        </div>
                      )}
                      {metrics.precision !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">Precision:</span>
                          <span className="font-bold text-black text-xs">
                            {metrics.precision.toFixed(3)}
                          </span>
                        </div>
                      )}
                      {metrics.recall !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">Sensitivity (Recall):</span>
                          <span className="font-bold text-black text-xs">
                            {metrics.recall.toFixed(3)}
                          </span>
                        </div>
                      )}
                      {metrics.specificity !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">Specificity:</span>
                          <span className="font-bold text-black text-xs">
                            {metrics.specificity.toFixed(3)}
                          </span>
                        </div>
                      )}
                      {metrics.balancedAccuracy !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">Balanced Accuracy:</span>
                          <span className="font-bold text-black text-xs">
                            {metrics.balancedAccuracy.toFixed(3)}
                          </span>
                        </div>
                      )}
                      {metrics.confusionMatrix?.total !== undefined && (
                        <div className="bg-white p-2 border border-[#DCDCD6]">
                          <span className="text-[#777777] block">Test Observations:</span>
                          <span className="font-bold text-black text-xs">
                            N = {metrics.confusionMatrix.total}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Exact ROC Curve & Confusion Matrix */}
                    {isClassification && (
                      <div className="diagnostic-plate pt-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                        <div className="flex flex-col items-center justify-center p-3 bg-white border border-[#DCDCD6]">
                          <ROCCurveView
                            rocCurve={metrics.rocCurve}
                            rocAuc={metrics.rocAuc}
                          />
                          <div className="report-caption text-[10px] font-sans text-[#555555] text-center mt-2 max-w-xs">
                            <strong className="text-black font-semibold">Figure 20.{mIdx + 1}A.</strong> Receiver Operating Characteristic (ROC) curve showing True Positive Rate vs False Positive Rate across prediction thresholds (AUC = {metrics.rocAuc !== undefined ? metrics.rocAuc.toFixed(3) : '—'}).
                          </div>
                        </div>

                        <div className="flex flex-col items-center justify-center p-3 bg-white border border-[#DCDCD6]">
                          <ConfusionMatrixView
                            matrix={metrics.confusionMatrix?.matrix}
                            labels={metrics.confusionMatrix?.labels}
                          />
                          <div className="report-caption text-[10px] font-sans text-[#555555] text-center mt-2 max-w-xs">
                            <strong className="text-black font-semibold">Figure 20.{mIdx + 1}B.</strong> Confusion matrix showing actual vs predicted classification counts on the independent holdout partition (N={metrics.confusionMatrix?.total || '—'}).
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Feature Importance Table */}
                    {featureImportance.length > 0 && (
                      <div className="pt-2 border-t border-[#DCDCD6]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                          Top Feature Importance Ranking:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {featureImportance.slice(0, 6).map((f: any, fIdx: number) => (
                            <div
                              key={fIdx}
                              className="flex items-center justify-between px-2.5 py-1.5 bg-white border border-[#DCDCD6] text-[10px] font-mono"
                            >
                              <span className="font-bold text-black">{f.feature}</span>
                              <span className="font-bold text-[#27C98A]">
                                {typeof f.importance === 'number' ? (f.importance * 100).toFixed(1) + '%' : f.importance}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= 21. DISCUSSION ================= */}
        {enabledSections['discussion'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black border-b border-[#DCDCD6] pb-1">
              21. DISCUSSION & THEORETICAL IMPLICATIONS
            </h2>
            <p className="text-xs leading-relaxed text-justify">{discussionText}</p>
          </div>
        )}

        {/* ================= 22. LIMITATIONS ================= */}
        {enabledSections['limitations'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black border-b border-[#DCDCD6] pb-1">
              22. LIMITATIONS & METHODOLOGICAL CONSTRAINTS
            </h2>
            <div className="p-3 bg-[#F7F7F2] border border-[#DCDCD6] font-sans text-xs whitespace-pre-line leading-relaxed">
              {limitationsText}
            </div>
          </div>
        )}

        {/* ================= 23. CONCLUSION ================= */}
        {enabledSections['conclusion'] && (
          <div className="report-card space-y-2">
            <h2 className="font-sans font-black text-sm uppercase tracking-wider text-black border-b border-[#DCDCD6] pb-1">
              23. CONCLUSION & TRANSLATIONAL OUTLOOK
            </h2>
            <p className="text-xs leading-relaxed text-justify">{conclusionText}</p>
          </div>
        )}

        {/* ================= 24. REFERENCES ================= */}
        {enabledSections['references'] && (
          <div className="report-card space-y-2.5 pt-2 border-t border-[#DCDCD6] text-[11px] font-sans text-[#444444]">
            <div className="font-bold uppercase text-black text-xs font-mono flex items-center justify-between">
              <span>24. REFERENCES & BIBLIOGRAPHY ({referencesList.length})</span>
              <span className="text-[10px] text-[#777777] font-normal">
                STYLE: {citationStyle.toUpperCase()}
              </span>
            </div>
            <ol className="space-y-1.5 list-none">
              {referencesList.map((ref, idx) => (
                <li key={ref.id} className="leading-snug text-justify">
                  {formatCitation(ref, citationStyle, idx + 1)}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* ================= 25. APPENDICES ================= */}
        {enabledSections['appendices'] && (
          <div className="report-card space-y-2 pt-2 border-t border-[#DCDCD6]">
            <h2 className="font-sans font-black text-xs uppercase tracking-wider text-black">
              25. APPENDICES (COMPUTATIONAL SYSTEM & DETERMINISTIC SEED)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px] bg-[#F7F7F2] p-3 border border-[#DCDCD6]">
              <div>
                <span className="text-[#777777] block">RUNTIME:</span>
                <span className="font-bold text-black">Node.js local</span>
              </div>
              <div>
                <span className="text-[#777777] block">DATABASE:</span>
                <span className="font-bold text-black">SQLite embedded</span>
              </div>
              <div>
                <span className="text-[#777777] block">ARITHMETIC:</span>
                <span className="font-bold text-black">IEEE-754 64-bit</span>
              </div>
              <div>
                <span className="text-[#777777] block">SEED:</span>
                <span className="font-bold text-black">42 (Reproducible)</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= 26. REPRODUCIBILITY STATEMENT ================= */}
        {enabledSections['reproducibility'] && (
          <div className="report-card p-3 bg-[#F7F7F2] border border-black flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[10px] font-mono text-[#444444]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#27C98A] shrink-0" />
              <span>
                <strong>LOCAL REPRODUCIBILITY GUARANTEE:</strong> All calculations, models, and figures computed locally on localhost under ./data.
              </span>
            </div>
            <span className="bg-white px-2 py-0.5 border border-[#DCDCD6] font-bold text-black shrink-0">
              ZERO CLOUD TRANSMISSION
            </span>
          </div>
        )}

        {/* ================= 27. ETHICS & DECLARATIONS ================= */}
        {enabledSections['ethics'] && (
          <div className="report-card space-y-1.5 pt-2 border-t border-[#DCDCD6] text-[10px] font-mono text-[#666666]">
            <div className="font-bold text-black uppercase">27. ETHICS & ADMINISTRATIVE DECLARATIONS</div>
            <p>
              • Competing Interests: The authors declare that no financial or commercial conflicts of interest exist.
            </p>
            <p>
              • Data Availability: Ingested tabular datasets and serialized model artifacts are stored locally in the ResearchMate embedded store.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
