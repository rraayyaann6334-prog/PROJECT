export type OperatingMode = 'general' | 'web_search' | 'researchmate';
export type QueryRoute = 'document' | 'general' | 'web_search' | 'mixed' | 'dataset';

export interface RoutingDecision {
  mode: OperatingMode;
  route: QueryRoute;
  useWebSearch: boolean;
  useDocuments: boolean;
  useDatasetTools: boolean;
  reason: string;
}

const RECENCY_OR_WEB_PATTERN =
  /\b(latest|recent|recently|current|currently|today|2025|2026|news|state of|breakthrough|published|literature|external|internet|online|search web|find papers|find research|published studies|compare two)\b/i;

const DOCUMENT_PATTERN =
  /\b(report|pdf|docx|document|paper|uploaded|page\s*\d+|p\.\s*\d+|table\s*\d+|first table|second table|third table|methodology|limitations|results section|abstract|conclusion|appendix|citation in my)\b/i;

const DATASET_PATTERN =
  /\b(dataset|csv|xlsx|excel|row|rows|column|columns|missing value|missing|duplicate|outlier|distribution|benign|malignant|correlat|heatmap|p-value|p value|t-test|ttest|anova|mann-whitney|chi-square|regression|logistic regression|random forest|decision tree|svm|knn|naive bayes|confusion matrix|roc|auc|roc-auc|feature importance|accuracy|f1|algorithm is most suitable|trained model|our model|my model)\b/i;

const MIXED_COMPARISON_PATTERN =
  /\b(compare\s+(my|our)\b|with\s+(current|external|published|literature|state of the art)|scientifically reasonable|benchmark against literature|external research|literature comparison)\b/i;

/**
 * Intelligent 4-route classifier that preserves Mode boundaries while dynamically
 * resolving required data sources (uploaded documents, dataset compute tools, or live web search).
 */
export function routeUserQuery(params: {
  prompt: string;
  mode: OperatingMode;
  hasProject: boolean;
  hasDataset: boolean;
  hasDocuments: boolean;
  historyText?: string;
}): RoutingDecision {
  const { prompt, mode, hasProject, hasDataset, hasDocuments, historyText = '' } = params;
  const q = prompt.trim();
  const combined = `${q} ${historyText.slice(-300)}`.toLowerCase();

  // Mode A: GENERAL AI MODE
  if (mode === 'general') {
    const needsLiveWeb = RECENCY_OR_WEB_PATTERN.test(q);
    return {
      mode,
      route: needsLiveWeb ? 'web_search' : 'general',
      useWebSearch: needsLiveWeb,
      useDocuments: false,
      useDatasetTools: false,
      reason: needsLiveWeb
        ? 'General AI Mode detected a time-sensitive or external lookup query; enabling live Web Search.'
        : 'General AI Mode handling conceptual/general knowledge query directly with active cloud AI.',
    };
  }

  // Mode B: WEB SEARCH MODE
  if (mode === 'web_search') {
    return {
      mode,
      route: 'web_search',
      useWebSearch: true,
      useDocuments: hasDocuments && DOCUMENT_PATTERN.test(q),
      useDatasetTools: false,
      reason: 'Web Search Mode executes live internet search with cited URLs.',
    };
  }

  // Mode C: RESEARCHMATE MODE (4-Route Intelligent Classifier)
  const mentionsMix = MIXED_COMPARISON_PATTERN.test(q);
  const mentionsDoc = DOCUMENT_PATTERN.test(q);
  const mentionsDataset = DATASET_PATTERN.test(q);
  const mentionsWeb = RECENCY_OR_WEB_PATTERN.test(q);

  // Route 3: Mixed Questions (Compare uploaded research/model with external literature)
  if (mentionsMix || ((mentionsDoc || mentionsDataset) && mentionsWeb)) {
    return {
      mode,
      route: 'mixed',
      useWebSearch: true,
      useDocuments: hasDocuments || hasProject,
      useDatasetTools: hasDataset,
      reason:
        'Route 3 (Mixed): Combining uploaded project documents/datasets with live internet literature comparison.',
    };
  }

  // Route 1: Uploaded Document / Report Questions
  if (mentionsDoc && (hasDocuments || hasProject)) {
    return {
      mode,
      route: 'document',
      useWebSearch: false,
      useDocuments: true,
      useDatasetTools: mentionsDataset && hasDataset,
      reason: 'Route 1 (Uploaded Report/Document): Searching indexed document passages with page/table citations.',
    };
  }

  // Route 4: Dataset / ML / Statistical Calculation Questions
  if (mentionsDataset && (hasDataset || hasProject)) {
    return {
      mode,
      route: 'dataset',
      useWebSearch: false,
      useDocuments: hasDocuments,
      useDatasetTools: true,
      reason: 'Route 4 (Dataset & ML Intelligence): Running real statistical and ML computations on active project data.',
    };
  }

  // Follow-up context inside a dataset/document thread
  if (
    hasDataset &&
    /\b(apply to my|in my data|this dataset|earlier model|compare it with|both models)\b/i.test(combined)
  ) {
    return {
      mode,
      route: 'dataset',
      useWebSearch: false,
      useDocuments: hasDocuments,
      useDatasetTools: true,
      reason: 'Route 4 (Follow-up Dataset Context): Grounding response in active project dataset and ML models.',
    };
  }

  // Route 2: Questions Outside the Report
  if (mentionsWeb) {
    return {
      mode,
      route: 'web_search',
      useWebSearch: true,
      useDocuments: false,
      useDatasetTools: false,
      reason: 'Route 2 (External/Recent Query): Running OpenAI Web Search without forcing document upload.',
    };
  }

  return {
    mode,
    route: 'general',
    useWebSearch: false,
    useDocuments: hasDocuments,
    useDatasetTools: false,
    reason: 'Route 2 (General Scientific/Conceptual Knowledge): Answering directly with GPT-6.2 Sol.',
  };
}
