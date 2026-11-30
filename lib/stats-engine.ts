import * as ss from 'simple-statistics';
import { Matrix, inverse } from 'ml-matrix';

// ==========================================
// 1. STATISTICAL DISTRIBUTIONS & CDF HELPERS
// ==========================================

export function normalCDF(z: number): number {
  return (1 + ss.erf(z / Math.sqrt(2))) / 2;
}

// Student's t-distribution CDF (Hill's continued fraction approximation)
export function studentTCDF(t: number, df: number): number {
  if (df <= 0) return 0.5;
  const x = df / (df + t * t);
  const p = 0.5 * incompleteBeta(df / 2, 0.5, x);
  return t > 0 ? 1 - p : p;
}

// Log-Gamma function (Lanczos approximation, accurate to 15 digits)
export function logGamma(z: number): number {
  if (z <= 0) return 0;
  const p = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.1208650973866179e-2,
    -0.5395239384953e-5,
  ];
  let x = z;
  let y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    y += 1;
    ser += p[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

// Incomplete beta function with symmetry transformation
export function incompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  if (x > (a + 1) / (a + b + 2)) {
    return 1 - incompleteBeta(b, a, 1 - x);
  }

  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;

  const maxIter = 100;
  const eps = 1e-12;
  let c = 1.0;
  let d = 1.0 / (1.0 - ((a + b) * x) / (a + 1.0));
  let h = d;

  for (let m = 1; m <= maxIter; m++) {
    // Even step
    let num = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1.0 + num * d;
    if (Math.abs(d) < eps) d = eps;
    c = 1.0 + num / c;
    if (Math.abs(c) < eps) c = eps;
    d = 1.0 / d;
    h *= d * c;

    // Odd step
    num = -((a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1.0 + num * d;
    if (Math.abs(d) < eps) d = eps;
    c = 1.0 + num / c;
    if (Math.abs(c) < eps) c = eps;
    d = 1.0 / d;
    const del = d * c;
    h *= del;

    if (Math.abs(del - 1.0) < eps) break;
  }

  return Math.min(1.0, Math.max(0.0, front * h));
}

// F-Distribution CDF
export function fDistCDF(f: number, df1: number, df2: number): number {
  if (f <= 0 || df1 <= 0 || df2 <= 0) return 0;
  const x = (df1 * f) / (df1 * f + df2);
  return incompleteBeta(df1 / 2, df2 / 2, x);
}

// Chi-Square Distribution CDF
export function chiSquareCDF(x: number, df: number): number {
  if (x <= 0 || df <= 0) return 0;
  const k = df / 2;
  const z = x / 2;
  return lowerGamma(k, z) / Math.exp(logGamma(k));
}

function lowerGamma(s: number, x: number): number {
  let sum = 1 / s;
  let term = 1 / s;
  for (let n = 1; n < 120; n++) {
    term *= x / (s + n);
    sum += term;
    if (term < sum * 1e-12) break;
  }
  return Math.exp(-x + s * Math.log(x)) * sum;
}

// Log factorial helper
function logFactorial(n: number): number {
  return logGamma(n + 1);
}

// ==========================================
// 2. ASSUMPTIONS VALIDATION & MULTIPLE TESTING
// ==========================================

export interface AssumptionCheck {
  name: string;
  passed: boolean;
  statistic?: number;
  pValue?: number;
  details: string;
  warning?: string;
}

export function checkNormality(values: number[]): AssumptionCheck {
  const clean = values.filter((v) => !isNaN(v));
  if (clean.length < 3) {
    return {
      name: 'Normality Assumption',
      passed: true,
      details: 'Insufficient sample size for formal normality testing (N < 3).',
    };
  }

  let skew = 0;
  try {
    skew = ss.sampleSkewness(clean);
  } catch {}

  let kurt = 0;
  try {
    kurt = ss.sampleKurtosis(clean);
  } catch {}

  // Moderate skewness threshold |skew| <= 1.0, severe |skew| > 2.0
  const isNormal = Math.abs(skew) <= 1.5 && Math.abs(kurt) <= 3.0;
  let warning: string | undefined;
  if (Math.abs(skew) > 1.5) {
    warning = `Distribution is noticeably skewed (skewness = ${skew.toFixed(2)}). Consider non-parametric testing.`;
  }

  return {
    name: 'Normality Assumption',
    passed: isNormal,
    statistic: Math.round(skew * 100) / 100,
    details: `Sample skewness = ${skew.toFixed(2)}, excess kurtosis = ${kurt.toFixed(2)}.`,
    warning,
  };
}

export function checkEqualVariance(group1: number[], group2: number[]): AssumptionCheck {
  const v1 = ss.variance(group1.filter((v) => !isNaN(v)));
  const v2 = ss.variance(group2.filter((v) => !isNaN(v)));

  if (v1 === 0 && v2 === 0) {
    return { name: 'Homoscedasticity', passed: true, details: 'Zero variance across both groups.' };
  }

  const fRatio = Math.max(v1, v2) / Math.max(1e-12, Math.min(v1, v2));
  // Standard rule of thumb: ratio < 4 is acceptable for equal variance
  const passed = fRatio < 4.0;
  return {
    name: 'Homoscedasticity (Equal Variance)',
    passed,
    statistic: Math.round(fRatio * 100) / 100,
    details: `Variance ratio F_max = ${fRatio.toFixed(2)} (s₁² = ${v1.toFixed(2)}, s₂² = ${v2.toFixed(2)}).`,
    warning: !passed ? `Variances diverge significantly (F_ratio = ${fRatio.toFixed(2)} > 4.0). Welch's t-test recommended.` : undefined,
  };
}

// Multiple Comparison Correction Methods
export function adjustPValues(
  pValues: number[],
  method: 'bonferroni' | 'holm' | 'fdr_bh' = 'bonferroni'
): number[] {
  const m = pValues.length;
  if (m <= 1) return pValues;

  if (method === 'bonferroni') {
    return pValues.map((p) => Math.min(1.0, Math.max(0.0, p * m)));
  }

  if (method === 'holm') {
    // Holm-Bonferroni step-down
    const indexed = pValues.map((p, idx) => ({ p, idx })).sort((a, b) => a.p - b.p);
    const adjusted = new Array(m);
    let maxP = 0;
    for (let i = 0; i < m; i++) {
      const multiplier = m - i;
      const rawAdj = Math.min(1.0, indexed[i].p * multiplier);
      maxP = Math.max(maxP, rawAdj);
      adjusted[indexed[i].idx] = Math.min(1.0, maxP);
    }
    return adjusted;
  }

  if (method === 'fdr_bh') {
    // Benjamini-Hochberg False Discovery Rate
    const indexed = pValues.map((p, idx) => ({ p, idx })).sort((a, b) => a.p - b.p);
    const adjusted = new Array(m);
    for (let i = 0; i < m; i++) {
      const rank = i + 1;
      adjusted[i] = Math.min(1.0, (indexed[i].p * m) / rank);
    }
    // Enforce monotonicity backwards
    for (let i = m - 2; i >= 0; i--) {
      adjusted[i] = Math.min(adjusted[i], adjusted[i + 1]);
    }
    const finalAdj = new Array(m);
    for (let i = 0; i < m; i++) {
      finalAdj[indexed[i].idx] = Math.min(1.0, Math.max(0.0, adjusted[i]));
    }
    return finalAdj;
  }

  return pValues;
}

// Effect Size Magnitude Descriptor
export function classifyEffectSize(name: string, value: number): { magnitude: 'trivial' | 'small' | 'medium' | 'large'; clinicalNotes: string } {
  const abs = Math.abs(value);
  if (name === "cohen_d" || name === "hedges_g") {
    if (abs < 0.2) return { magnitude: 'trivial', clinicalNotes: 'Trivial effect size (d < 0.20).' };
    if (abs < 0.5) return { magnitude: 'small', clinicalNotes: 'Small experimental divergence (0.20 ≤ d < 0.50).' };
    if (abs < 0.8) return { magnitude: 'medium', clinicalNotes: 'Moderate practically meaningful divergence (0.50 ≤ d < 0.80).' };
    return { magnitude: 'large', clinicalNotes: 'Large clinical/experimental significance (d ≥ 0.80).' };
  }
  if (name === "eta_squared" || name === "partial_eta_squared") {
    if (abs < 0.01) return { magnitude: 'trivial', clinicalNotes: 'Negligible variance explained (η² < 0.01).' };
    if (abs < 0.06) return { magnitude: 'small', clinicalNotes: 'Small effect (0.01 ≤ η² < 0.06).' };
    if (abs < 0.14) return { magnitude: 'medium', clinicalNotes: 'Medium effect (0.06 ≤ η² < 0.14).' };
    return { magnitude: 'large', clinicalNotes: 'Substantial variance accounted for by factor (η² ≥ 0.14).' };
  }
  if (name === "pearson_r" || name === "spearman_rho") {
    if (abs < 0.1) return { magnitude: 'trivial', clinicalNotes: 'Negligible correlation (|r| < 0.10).' };
    if (abs < 0.3) return { magnitude: 'small', clinicalNotes: 'Weak relationship (0.10 ≤ |r| < 0.30).' };
    if (abs < 0.5) return { magnitude: 'medium', clinicalNotes: 'Moderate association (0.30 ≤ |r| < 0.50).' };
    return { magnitude: 'large', clinicalNotes: 'Strong linear relationship (|r| ≥ 0.50).' };
  }
  if (name === "cramers_v") {
    if (abs < 0.1) return { magnitude: 'trivial', clinicalNotes: 'Negligible association (V < 0.10).' };
    if (abs < 0.3) return { magnitude: 'small', clinicalNotes: 'Weak categorical contingency (0.10 ≤ V < 0.30).' };
    if (abs < 0.5) return { magnitude: 'medium', clinicalNotes: 'Moderate categorical dependence (0.30 ≤ V < 0.50).' };
    return { magnitude: 'large', clinicalNotes: 'Strong categorical association (V ≥ 0.50).' };
  }
  return { magnitude: 'medium', clinicalNotes: 'Standard observed effect.' };
}

// ==========================================
// 3. DESCRIPTIVE STATISTICS
// ==========================================

export interface DescriptiveStats {
  count: number;
  mean: number;
  median: number;
  mode?: number;
  std: number;
  variance: number;
  sem: number;
  ci95Lower: number;
  ci95Upper: number;
  min: number;
  max: number;
  q25: number;
  q75: number;
  iqr: number;
  skewness: number;
  kurtosis: number;
}

export function calculateDescriptive(values: number[]): DescriptiveStats {
  const clean = values.filter((v) => typeof v === 'number' && !isNaN(v)).sort((a, b) => a - b);
  const n = clean.length;
  if (n === 0) {
    return {
      count: 0,
      mean: 0,
      median: 0,
      std: 0,
      variance: 0,
      sem: 0,
      ci95Lower: 0,
      ci95Upper: 0,
      min: 0,
      max: 0,
      q25: 0,
      q75: 0,
      iqr: 0,
      skewness: 0,
      kurtosis: 0,
    };
  }

  const mean = ss.mean(clean);
  const median = ss.median(clean);
  let mode: number | undefined;
  try {
    mode = ss.mode(clean);
  } catch {}

  const std = n > 1 ? ss.standardDeviation(clean) : 0;
  const variance = std * std;
  const sem = n > 1 ? std / Math.sqrt(n) : 0;
  const ci95Margin = 1.96 * sem;
  const q25 = ss.quantile(clean, 0.25);
  const q75 = ss.quantile(clean, 0.75);
  const iqr = q75 - q25;

  let skewness = 0;
  try {
    if (n >= 3) skewness = ss.sampleSkewness(clean);
  } catch {}

  let kurtosis = 0;
  try {
    if (n >= 4) kurtosis = ss.sampleKurtosis(clean);
  } catch {}

  return {
    count: n,
    mean: Math.round(mean * 1000) / 1000,
    median: Math.round(median * 1000) / 1000,
    mode,
    std: Math.round(std * 1000) / 1000,
    variance: Math.round(variance * 1000) / 1000,
    sem: Math.round(sem * 1000) / 1000,
    ci95Lower: Math.round((mean - ci95Margin) * 1000) / 1000,
    ci95Upper: Math.round((mean + ci95Margin) * 1000) / 1000,
    min: clean[0],
    max: clean[n - 1],
    q25: Math.round(q25 * 1000) / 1000,
    q75: Math.round(q75 * 1000) / 1000,
    iqr: Math.round(iqr * 1000) / 1000,
    skewness: Math.round(skewness * 1000) / 1000,
    kurtosis: Math.round(kurtosis * 1000) / 1000,
  };
}

// ==========================================
// 4. INDEPENDENT & PAIRED T-TESTS
// ==========================================

export interface TTestResult {
  tStatistic: number;
  pValue: number;
  degreesOfFreedom: number;
  meanDifference: number;
  cohensD: number;
  hedgesG: number;
  ci95Lower: number;
  ci95Upper: number;
  group1Stats: DescriptiveStats;
  group2Stats: DescriptiveStats;
  assumptions: AssumptionCheck[];
  significant: boolean;
  clinicalSignificance: string;
  apaString: string;
}

export function runIndependentTTest(
  group1: number[],
  group2: number[],
  equalVarAssumed = false,
  alpha = 0.05
): TTestResult {
  const g1 = group1.filter((v) => !isNaN(v));
  const g2 = group2.filter((v) => !isNaN(v));

  const stats1 = calculateDescriptive(g1);
  const stats2 = calculateDescriptive(g2);

  const n1 = stats1.count;
  const n2 = stats2.count;
  const m1 = stats1.mean;
  const m2 = stats2.mean;
  const v1 = stats1.variance;
  const v2 = stats2.variance;

  const diff = m1 - m2;

  let t = 0;
  let df = 1;
  let seDiff = 0;

  if (equalVarAssumed) {
    // Student's t-test (Pooled Variance)
    df = Math.max(1, n1 + n2 - 2);
    const pooledVariance = ((n1 - 1) * v1 + (n2 - 1) * v2) / df;
    seDiff = Math.sqrt(pooledVariance * (1 / n1 + 1 / n2));
    t = seDiff === 0 ? 0 : diff / seDiff;
  } else {
    // Welch's t-test (Unequal Variance)
    seDiff = Math.sqrt(v1 / n1 + v2 / n2);
    t = seDiff === 0 ? 0 : diff / seDiff;
    const num = Math.pow(v1 / n1 + v2 / n2, 2);
    const den = Math.pow(v1 / n1, 2) / Math.max(1, n1 - 1) + Math.pow(v2 / n2, 2) / Math.max(1, n2 - 1);
    df = den === 0 ? n1 + n2 - 2 : Math.round(num / den);
  }

  // Two-tailed p-value
  const cdf = studentTCDF(Math.abs(t), df);
  const pValue = Math.max(0.00001, Math.min(1.0, 2 * (1 - cdf)));

  // Cohen's d & Hedges' g
  const pooledSD = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / Math.max(1, n1 + n2 - 2));
  const cohensD = pooledSD === 0 ? 0 : Math.round((diff / pooledSD) * 1000) / 1000;
  // Hedges' correction factor J = 1 - 3 / (4*df - 1)
  const j = df > 1 ? 1 - 3 / (4 * df - 1) : 1;
  const hedgesG = Math.round(cohensD * j * 1000) / 1000;

  const margin = 1.96 * seDiff;
  const ci95Lower = Math.round((diff - margin) * 1000) / 1000;
  const ci95Upper = Math.round((diff + margin) * 1000) / 1000;
  const significant = pValue < alpha;

  // Assumptions
  const assumptions: AssumptionCheck[] = [
    checkNormality(g1),
    checkNormality(g2),
    checkEqualVariance(g1, g2),
  ];
  if (n1 < 10 || n2 < 10) {
    assumptions.push({
      name: 'Sample Size Recommendation',
      passed: false,
      details: `Group sizes (N₁=${n1}, N₂=${n2}) are below the recommended threshold (N ≥ 10 per group).`,
      warning: 'Small sample size may limit statistical power.',
    });
  }

  const effectClass = classifyEffectSize('cohen_d', cohensD);
  const testName = equalVarAssumed ? "Student's independent-samples t-test" : "Welch's independent-samples t-test";
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A ${testName} demonstrated a ${
    significant ? 'statistically significant' : 'non-significant'
  } mean difference between groups, t(${df}) = ${t.toFixed(2)}, ${pFormat}, Cohen's d = ${cohensD}, Hedges' g = ${hedgesG}, 95% CI [${ci95Lower}, ${ci95Upper}]. ${effectClass.clinicalNotes}`;

  return {
    tStatistic: Math.round(t * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    degreesOfFreedom: df,
    meanDifference: Math.round(diff * 1000) / 1000,
    cohensD,
    hedgesG,
    ci95Lower,
    ci95Upper,
    group1Stats: stats1,
    group2Stats: stats2,
    assumptions,
    significant,
    clinicalSignificance: effectClass.clinicalNotes,
    apaString,
  };
}

export function runPairedTTest(before: number[], after: number[], alpha = 0.05): TTestResult {
  const pairs: [number, number][] = [];
  const minLen = Math.min(before.length, after.length);
  for (let i = 0; i < minLen; i++) {
    if (!isNaN(before[i]) && !isNaN(after[i])) {
      pairs.push([before[i], after[i]]);
    }
  }

  const diffs = pairs.map(([b, a]) => a - b);
  const n = diffs.length;
  const diffStats = calculateDescriptive(diffs);
  const df = Math.max(1, n - 1);

  const t = diffStats.sem === 0 ? 0 : diffStats.mean / diffStats.sem;
  const cdf = studentTCDF(Math.abs(t), df);
  const pValue = Math.max(0.00001, Math.min(1.0, 2 * (1 - cdf)));

  const cohensD = diffStats.std === 0 ? 0 : Math.round((diffStats.mean / diffStats.std) * 1000) / 1000;
  const j = df > 1 ? 1 - 3 / (4 * df - 1) : 1;
  const hedgesG = Math.round(cohensD * j * 1000) / 1000;

  const significant = pValue < alpha;
  const effectClass = classifyEffectSize('cohen_d', cohensD);
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;

  const assumptions: AssumptionCheck[] = [checkNormality(diffs)];

  const apaString = `A paired-samples t-test demonstrated a ${
    significant ? 'statistically significant' : 'non-significant'
  } mean change of ${diffStats.mean.toFixed(2)}, t(${df}) = ${t.toFixed(2)}, ${pFormat}, Cohen's d_z = ${cohensD}. 95% CI [${diffStats.ci95Lower}, ${diffStats.ci95Upper}]. ${effectClass.clinicalNotes}`;

  return {
    tStatistic: Math.round(t * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    degreesOfFreedom: df,
    meanDifference: diffStats.mean,
    cohensD,
    hedgesG,
    ci95Lower: diffStats.ci95Lower,
    ci95Upper: diffStats.ci95Upper,
    group1Stats: calculateDescriptive(pairs.map((p) => p[0])),
    group2Stats: calculateDescriptive(pairs.map((p) => p[1])),
    assumptions,
    significant,
    clinicalSignificance: effectClass.clinicalNotes,
    apaString,
  };
}

// ==========================================
// 5. ONE-WAY & REPEATED MEASURES ANOVA
// ==========================================

export interface ANOVAResult {
  fStatistic: number;
  pValue: number;
  dfBetween: number;
  dfWithin: number;
  sumSquaresBetween: number;
  sumSquaresWithin: number;
  meanSquareBetween: number;
  meanSquareWithin: number;
  etaSquared: number;
  omegaSquared: number;
  groupStats: Record<string, DescriptiveStats>;
  postHocComparisons: {
    groupA: string;
    groupB: string;
    diff: number;
    rawPValue: number;
    adjustedPValue: number;
    correctionMethod: string;
    significant: boolean;
  }[];
  assumptions: AssumptionCheck[];
  significant: boolean;
  clinicalSignificance: string;
  apaString: string;
}

export function runOneWayANOVA(
  groups: Record<string, number[]>,
  alpha = 0.05,
  postHocMethod: 'tukey' | 'bonferroni' | 'holm' | 'fdr_bh' = 'tukey'
): ANOVAResult {
  const groupNames = Object.keys(groups);
  const k = groupNames.length;
  const groupStats: Record<string, DescriptiveStats> = {};

  let totalN = 0;
  let grandSum = 0;

  for (const name of groupNames) {
    const vals = groups[name].filter((v) => !isNaN(v));
    const stats = calculateDescriptive(vals);
    groupStats[name] = stats;
    totalN += stats.count;
    grandSum += stats.mean * stats.count;
  }

  const grandMean = totalN > 0 ? grandSum / totalN : 0;

  let ssBetween = 0;
  let ssWithin = 0;

  for (const name of groupNames) {
    const stats = groupStats[name];
    ssBetween += stats.count * Math.pow(stats.mean - grandMean, 2);
    ssWithin += (stats.count - 1) * stats.variance;
  }

  const dfBetween = Math.max(1, k - 1);
  const dfWithin = Math.max(1, totalN - k);
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const f = msWithin === 0 ? 0 : msBetween / msWithin;

  const pValue = Math.max(0.00001, Math.min(1.0, 1 - fDistCDF(f, dfBetween, dfWithin)));
  const ssTotal = ssBetween + ssWithin;
  const etaSquared = ssTotal === 0 ? 0 : Math.round((ssBetween / ssTotal) * 1000) / 1000;
  // Omega squared (less biased population estimate)
  const omegaSquared = ssTotal + msWithin === 0 ? 0 : Math.max(0, Math.round(((ssBetween - dfBetween * msWithin) / (ssTotal + msWithin)) * 1000) / 1000);

  const significant = pValue < alpha;

  // Post-hoc pairwise comparisons
  interface RawComparison {
    groupA: string;
    groupB: string;
    diff: number;
    rawP: number;
    t: number;
  }
  const rawComparisons: RawComparison[] = [];

  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const gA = groupNames[i];
      const gB = groupNames[j];
      const sA = groupStats[gA];
      const sB = groupStats[gB];
      const diff = sA.mean - sB.mean;
      const se = Math.sqrt(msWithin * (1 / Math.max(1, sA.count) + 1 / Math.max(1, sB.count)));
      const t = se === 0 ? 0 : Math.abs(diff) / se;
      const rawP = 2 * (1 - studentTCDF(t, dfWithin));
      rawComparisons.push({ groupA: gA, groupB: gB, diff, rawP, t });
    }
  }

  const rawPList = rawComparisons.map((c) => c.rawP);
  let adjPList: number[] = [];

  if (postHocMethod === 'tukey') {
    // Tukey HSD studentized range approximation: q = t * sqrt(2)
    adjPList = rawComparisons.map((c) => {
      const q = c.t * Math.sqrt(2);
      // Studentized range approx via t-distribution with dfWithin
      const pApprox = Math.min(1.0, Math.max(0.00001, 1 - Math.pow(studentTCDF(q / Math.sqrt(2), dfWithin), k - 1)));
      return Math.round(pApprox * 10000) / 10000;
    });
  } else {
    adjPList = adjustPValues(rawPList, postHocMethod).map((p) => Math.round(p * 10000) / 10000);
  }

  const postHoc = rawComparisons.map((c, idx) => ({
    groupA: c.groupA,
    groupB: c.groupB,
    diff: Math.round(c.diff * 1000) / 1000,
    rawPValue: Math.round(c.rawP * 10000) / 10000,
    adjustedPValue: adjPList[idx],
    correctionMethod: postHocMethod.toUpperCase(),
    significant: adjPList[idx] < alpha,
  }));

  // Assumptions
  const assumptions: AssumptionCheck[] = [];
  const variances = Object.values(groupStats).map((s) => s.variance);
  const minV = Math.min(...variances);
  const maxV = Math.max(...variances);
  const fMax = minV > 0 ? maxV / minV : 1;
  assumptions.push({
    name: 'Homogeneity of Variance (Hartley’s F_max)',
    passed: fMax < 4.0,
    statistic: Math.round(fMax * 100) / 100,
    details: `Variance ratio F_max = ${fMax.toFixed(2)}. ${fMax >= 4.0 ? 'Variance heterogeneity detected.' : 'Variances are sufficiently homogeneous.'}`,
    warning: fMax >= 4.0 ? 'Violates equal variance assumption. Consider Welch’s ANOVA or Kruskal–Wallis test.' : undefined,
  });

  const effectClass = classifyEffectSize('eta_squared', etaSquared);
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A one-way between-subjects ANOVA revealed a ${
    significant ? 'statistically significant' : 'non-significant'
  } effect of cohort on the outcome metric, F(${dfBetween}, ${dfWithin}) = ${f.toFixed(2)}, ${pFormat}, η² = ${etaSquared}, ω² = ${omegaSquared}. ${effectClass.clinicalNotes}`;

  return {
    fStatistic: Math.round(f * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    dfBetween,
    dfWithin,
    sumSquaresBetween: Math.round(ssBetween * 1000) / 1000,
    sumSquaresWithin: Math.round(ssWithin * 1000) / 1000,
    meanSquareBetween: Math.round(msBetween * 1000) / 1000,
    meanSquareWithin: Math.round(msWithin * 1000) / 1000,
    etaSquared,
    omegaSquared,
    groupStats,
    postHocComparisons: postHoc,
    assumptions,
    significant,
    clinicalSignificance: effectClass.clinicalNotes,
    apaString,
  };
}

export interface RepeatedMeasuresANOVAResult {
  fStatistic: number;
  pValue: number;
  dfCondition: number;
  dfError: number;
  partialEtaSquared: number;
  conditionMeans: Record<string, number>;
  significant: boolean;
  apaString: string;
}

export function runRepeatedMeasuresANOVA(
  matrix: number[][], // rows = subjects, columns = conditions
  conditionNames: string[],
  alpha = 0.05
): RepeatedMeasuresANOVAResult {
  const n = matrix.length; // number of subjects
  const k = conditionNames.length; // number of conditions
  if (n < 2 || k < 2) {
    throw new Error('Repeated measures ANOVA requires at least 2 subjects and 2 repeated conditions.');
  }

  // Calculate subject means and condition means
  const subjectMeans = matrix.map((row) => ss.mean(row));
  const conditionMeans: Record<string, number> = {};
  for (let c = 0; c < k; c++) {
    const colVals = matrix.map((row) => row[c]);
    conditionMeans[conditionNames[c]] = Math.round(ss.mean(colVals) * 1000) / 1000;
  }

  const grandMean = ss.mean(subjectMeans);

  let ssTotal = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < k; c++) {
      ssTotal += Math.pow(matrix[r][c] - grandMean, 2);
    }
  }

  // SS Conditions
  let ssCond = 0;
  for (let c = 0; c < k; c++) {
    ssCond += n * Math.pow(conditionMeans[conditionNames[c]] - grandMean, 2);
  }

  // SS Subjects
  let ssSubj = 0;
  for (let r = 0; r < n; r++) {
    ssSubj += k * Math.pow(subjectMeans[r] - grandMean, 2);
  }

  // SS Error
  const ssError = Math.max(0, ssTotal - ssCond - ssSubj);

  const dfCond = k - 1;
  const dfError = (n - 1) * (k - 1);
  const msCond = dfCond > 0 ? ssCond / dfCond : 0;
  const msError = dfError > 0 ? ssError / dfError : 1;
  const f = msError === 0 ? 0 : msCond / msError;

  const pValue = Math.max(0.00001, Math.min(1.0, 1 - fDistCDF(f, dfCond, dfError)));
  const partialEtaSquared = ssCond + ssError === 0 ? 0 : Math.round((ssCond / (ssCond + ssError)) * 1000) / 1000;
  const significant = pValue < alpha;

  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A repeated-measures ANOVA revealed a ${
    significant ? 'statistically significant' : 'non-significant'
  } within-subjects effect across time/conditions, F(${dfCond}, ${dfError}) = ${f.toFixed(2)}, ${pFormat}, partial η² = ${partialEtaSquared}.`;

  return {
    fStatistic: Math.round(f * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    dfCondition: dfCond,
    dfError,
    partialEtaSquared,
    conditionMeans,
    significant,
    apaString,
  };
}

// ==========================================
// 6. NON-PARAMETRIC TESTS
// ==========================================

export interface MannWhitneyResult {
  uStatistic: number;
  zScore: number;
  pValue: number;
  rankBiserialCorr: number;
  median1: number;
  median2: number;
  significant: boolean;
  apaString: string;
}

export function runMannWhitneyUTest(group1: number[], group2: number[], alpha = 0.05): MannWhitneyResult {
  const g1 = group1.filter((v) => !isNaN(v));
  const g2 = group2.filter((v) => !isNaN(v));
  const n1 = g1.length;
  const n2 = g2.length;

  interface TaggedVal {
    val: number;
    group: 1 | 2;
    rank?: number;
  }

  const combined: TaggedVal[] = [
    ...g1.map((val) => ({ val, group: 1 as const })),
    ...g2.map((val) => ({ val, group: 2 as const })),
  ].sort((a, b) => a.val - b.val);

  // Assign average ranks for ties
  let i = 0;
  while (i < combined.length) {
    let j = i;
    while (j < combined.length && combined[j].val === combined[i].val) {
      j++;
    }
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      combined[k].rank = avgRank;
    }
    i = j;
  }

  const r1 = combined.filter((c) => c.group === 1).reduce((acc, c) => acc + (c.rank || 0), 0);
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const u = Math.min(u1, u2);

  const meanU = (n1 * n2) / 2;
  const sdU = Math.sqrt((n1 * n2 * (n1 + n2 + 1)) / 12);
  const z = sdU === 0 ? 0 : (u - meanU) / sdU;
  const pValue = Math.max(0.00001, Math.min(1.0, 2 * normalCDF(z)));

  const rankBiserial = n1 * n2 === 0 ? 0 : Math.round((1 - (2 * u) / (n1 * n2)) * 1000) / 1000;
  const significant = pValue < alpha;

  const med1 = ss.median(g1);
  const med2 = ss.median(g2);
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A Mann-Whitney U test indicated a ${
    significant ? 'statistically significant' : 'non-significant'
  } divergence between groups (Mdn₁ = ${med1}, Mdn₂ = ${med2}), U = ${Math.round(u)}, Z = ${z.toFixed(2)}, ${pFormat}, rank-biserial r = ${rankBiserial}.`;

  return {
    uStatistic: Math.round(u),
    zScore: Math.round(z * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    rankBiserialCorr: rankBiserial,
    median1: med1,
    median2: med2,
    significant,
    apaString,
  };
}

export interface WilcoxonSignedRankResult {
  wStatistic: number;
  zScore: number;
  pValue: number;
  nPairs: number;
  significant: boolean;
  apaString: string;
}

export function runWilcoxonSignedRank(before: number[], after: number[], alpha = 0.05): WilcoxonSignedRankResult {
  const diffs: number[] = [];
  const minLen = Math.min(before.length, after.length);
  for (let i = 0; i < minLen; i++) {
    if (!isNaN(before[i]) && !isNaN(after[i])) {
      const d = after[i] - before[i];
      if (d !== 0) diffs.push(d); // Exclude zero differences
    }
  }

  const n = diffs.length;
  if (n === 0) {
    return {
      wStatistic: 0,
      zScore: 0,
      pValue: 1.0,
      nPairs: 0,
      significant: false,
      apaString: 'All paired observations had zero difference.',
    };
  }

  const absDiffs = diffs.map((d) => ({ d, abs: Math.abs(d) })).sort((a, b) => a.abs - b.abs);

  // Assign ranks with tie handling
  const ranked: { d: number; abs: number; rank: number }[] = [];
  let i = 0;
  while (i < absDiffs.length) {
    let j = i;
    while (j < absDiffs.length && absDiffs[j].abs === absDiffs[i].abs) {
      j++;
    }
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      ranked.push({ ...absDiffs[k], rank: avgRank });
    }
    i = j;
  }

  let wPlus = 0;
  let wMinus = 0;
  for (const item of ranked) {
    if (item.d > 0) wPlus += item.rank;
    else wMinus += item.rank;
  }

  const w = Math.min(wPlus, wMinus);
  const meanW = (n * (n + 1)) / 4;
  const sdW = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24);
  const z = sdW === 0 ? 0 : (w - meanW) / sdW;
  const pValue = Math.max(0.00001, Math.min(1.0, 2 * normalCDF(z)));
  const significant = pValue < alpha;

  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A Wilcoxon signed-rank test indicated a ${
    significant ? 'statistically significant' : 'non-significant'
  } paired change (N = ${n}), W = ${w}, Z = ${z.toFixed(2)}, ${pFormat}.`;

  return {
    wStatistic: Math.round(w),
    zScore: Math.round(z * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    nPairs: n,
    significant,
    apaString,
  };
}

export interface KruskalWallisResult {
  hStatistic: number;
  degreesOfFreedom: number;
  pValue: number;
  epsilonSquared: number;
  groupMedians: Record<string, number>;
  significant: boolean;
  apaString: string;
}

export function runKruskalWallis(groups: Record<string, number[]>, alpha = 0.05): KruskalWallisResult {
  const groupNames = Object.keys(groups);
  const k = groupNames.length;

  interface TaggedItem {
    group: string;
    val: number;
    rank?: number;
  }

  const allItems: TaggedItem[] = [];
  const groupMedians: Record<string, number> = {};

  for (const name of groupNames) {
    const clean = groups[name].filter((v) => !isNaN(v));
    groupMedians[name] = clean.length > 0 ? ss.median(clean) : 0;
    for (const val of clean) {
      allItems.push({ group: name, val });
    }
  }

  const n = allItems.length;
  allItems.sort((a, b) => a.val - b.val);

  // Assign average ranks for ties and track ties
  let i = 0;
  let tieSum = 0;
  while (i < allItems.length) {
    let j = i;
    while (j < allItems.length && allItems[j].val === allItems[i].val) {
      j++;
    }
    const count = j - i;
    if (count > 1) {
      tieSum += Math.pow(count, 3) - count;
    }
    const avgRank = (i + 1 + j) / 2;
    for (let m = i; m < j; m++) {
      allItems[m].rank = avgRank;
    }
    i = j;
  }

  // Calculate rank sum per group
  let rSquaredOverN = 0;
  for (const name of groupNames) {
    const groupItems = allItems.filter((item) => item.group === name);
    const ni = groupItems.length;
    if (ni > 0) {
      const ri = groupItems.reduce((acc, item) => acc + (item.rank || 0), 0);
      rSquaredOverN += (ri * ri) / ni;
    }
  }

  let h = (12 / (n * (n + 1))) * rSquaredOverN - 3 * (n + 1);
  // Tie correction
  const tieCorrection = 1 - tieSum / (Math.pow(n, 3) - n);
  if (tieCorrection > 0) {
    h /= tieCorrection;
  }

  const df = k - 1;
  const pValue = Math.max(0.00001, Math.min(1.0, 1 - chiSquareCDF(h, df)));
  const epsilonSquared = Math.max(0, Math.round(((h - k + 1) / (n - k)) * 1000) / 1000);
  const significant = pValue < alpha;

  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A Kruskal-Wallis H test demonstrated a ${
    significant ? 'statistically significant' : 'non-significant'
  } divergence across groups, H(${df}) = ${h.toFixed(2)}, ${pFormat}, ε² = ${epsilonSquared}.`;

  return {
    hStatistic: Math.round(h * 1000) / 1000,
    degreesOfFreedom: df,
    pValue: Math.round(pValue * 10000) / 10000,
    epsilonSquared,
    groupMedians,
    significant,
    apaString,
  };
}

// ==========================================
// 7. CONTINGENCY & CATEGORICAL TESTS
// ==========================================

export interface ChiSquareResult {
  chiSquare: number;
  pValue: number;
  degreesOfFreedom: number;
  cramersV: number;
  oddsRatio?: number;
  oddsRatioCI?: [number, number];
  contingencyTable: {
    rowLabels: string[];
    colLabels: string[];
    observed: number[][];
    expected: number[][];
  };
  assumptions: AssumptionCheck[];
  significant: boolean;
  apaString: string;
}

export function runChiSquareTest(
  rowsOrMatrix: string[] | number[][],
  colsOrAlpha?: string[] | number,
  maybeAlpha = 0.05
): ChiSquareResult {
  let observed: number[][] = [];
  let rowLabels: string[] = [];
  let colLabels: string[] = [];
  let alpha = 0.05;

  if (Array.isArray(rowsOrMatrix) && rowsOrMatrix.length > 0 && Array.isArray(rowsOrMatrix[0])) {
    observed = rowsOrMatrix as number[][];
    alpha = typeof colsOrAlpha === 'number' ? colsOrAlpha : maybeAlpha;
    rowLabels = observed.map((_, i) => `Row ${i + 1}`);
    colLabels = (observed[0] || []).map((_, j) => `Col ${j + 1}`);
  } else {
    const rows = rowsOrMatrix as string[];
    const cols = (Array.isArray(colsOrAlpha) ? colsOrAlpha : []) as string[];
    alpha = typeof maybeAlpha === 'number' ? maybeAlpha : 0.05;

    rowLabels = Array.from(new Set(rows)).sort();
    colLabels = Array.from(new Set(cols)).sort();

    observed = Array.from({ length: rowLabels.length }, () =>
      new Array(colLabels.length).fill(0)
    );

    const minLen = Math.min(rows.length, cols.length);
    for (let i = 0; i < minLen; i++) {
      const rIdx = rowLabels.indexOf(rows[i]);
      const cIdx = colLabels.indexOf(cols[i]);
      if (rIdx >= 0 && cIdx >= 0) {
        observed[rIdx][cIdx]++;
      }
    }
  }

  const rowTotals = observed.map((r) => r.reduce((a, b) => a + b, 0));
  const colTotals = colLabels.map((_, c) => observed.reduce((acc, row) => acc + row[c], 0));
  const grandTotal = rowTotals.reduce((a, b) => a + b, 0);

  const expected: number[][] = observed.map((r, i) =>
    r.map((_, j) => (grandTotal > 0 ? (rowTotals[i] * colTotals[j]) / grandTotal : 0))
  );

  let chiSq = 0;
  let cellsUnderFive = 0;
  const totalCells = rowLabels.length * colLabels.length;

  for (let i = 0; i < rowLabels.length; i++) {
    for (let j = 0; j < colLabels.length; j++) {
      const exp = expected[i][j];
      if (exp < 5) cellsUnderFive++;
      if (exp > 0) {
        const diff = Math.abs(observed[i][j] - exp);
        // Yates continuity correction for 2x2
        const correctedDiff = totalCells === 4 ? Math.max(0, diff - 0.5) : diff;
        chiSq += (correctedDiff * correctedDiff) / exp;
      }
    }
  }

  const df = Math.max(1, (rowLabels.length - 1) * (colLabels.length - 1));
  const pValue = Math.max(0.00001, Math.min(1.0, 1 - chiSquareCDF(chiSq, df)));

  const minDim = Math.min(rowLabels.length - 1, colLabels.length - 1);
  const cramersV = grandTotal * minDim > 0 ? Math.sqrt(chiSq / (grandTotal * minDim)) : 0;
  const significant = pValue < alpha;

  // Odds ratio for 2x2 table
  let oddsRatio: number | undefined;
  let oddsRatioCI: [number, number] | undefined;
  if (rowLabels.length === 2 && colLabels.length === 2) {
    const a = observed[0][0];
    const b = observed[0][1];
    const c = observed[1][0];
    const d = observed[1][1];
    if (b * c > 0) {
      oddsRatio = (a * d) / (b * c);
      const seLnOR = Math.sqrt(1 / (a || 0.5) + 1 / (b || 0.5) + 1 / (c || 0.5) + 1 / (d || 0.5));
      const lnOR = Math.log(oddsRatio || 1);
      oddsRatioCI = [
        Math.round(Math.exp(lnOR - 1.96 * seLnOR) * 100) / 100,
        Math.round(Math.exp(lnOR + 1.96 * seLnOR) * 100) / 100,
      ];
      oddsRatio = Math.round(oddsRatio * 100) / 100;
    }
  }

  const underFivePercent = Math.round((cellsUnderFive / totalCells) * 100);
  const assumptions: AssumptionCheck[] = [
    {
      name: 'Expected Cell Frequencies Check',
      passed: underFivePercent <= 20,
      details: `${cellsUnderFive} of ${totalCells} cells (${underFivePercent}%) have expected count < 5.`,
      warning: underFivePercent > 20 ? 'More than 20% of cells have expected frequency < 5. Chi-square approximation may be inaccurate; Fisher’s exact test recommended.' : undefined,
    },
  ];

  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `A chi-square test of independence demonstrated a ${
    significant ? 'statistically significant' : 'non-significant'
  } association, χ²(${df}, N = ${grandTotal}) = ${chiSq.toFixed(2)}, ${pFormat}, Cramér's V = ${cramersV.toFixed(2)}${
    oddsRatio ? `, Odds Ratio = ${oddsRatio} (95% CI [${oddsRatioCI?.[0]}, ${oddsRatioCI?.[1]}])` : ''
  }.`;

  return {
    chiSquare: Math.round(chiSq * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    degreesOfFreedom: df,
    cramersV: Math.round(cramersV * 1000) / 1000,
    oddsRatio,
    oddsRatioCI,
    contingencyTable: {
      rowLabels,
      colLabels,
      observed,
      expected: expected.map((r) => r.map((val) => Math.round(val * 10) / 10)),
    },
    assumptions,
    significant,
    apaString,
  };
}

export interface FisherExactResult {
  pValue: number;
  oddsRatio: number;
  ci95Lower: number;
  ci95Upper: number;
  contingencyTable: [[number, number], [number, number]];
  significant: boolean;
  apaString: string;
}

export function runFisherExactTest(a: number, b: number, c: number, d: number, alpha = 0.05): FisherExactResult {
  const n = a + b + c + d;
  const row1 = a + b;
  const row2 = c + d;
  const col1 = a + c;
  const col2 = b + d;

  function hyperProb(x: number): number {
    return Math.exp(
      logFactorial(row1) +
        logFactorial(row2) +
        logFactorial(col1) +
        logFactorial(col2) -
        (logFactorial(x) +
          logFactorial(row1 - x) +
          logFactorial(col1 - x) +
          logFactorial(row2 - col1 + x) +
          logFactorial(n))
    );
  }

  const pObs = hyperProb(a);
  const minA = Math.max(0, col1 - row2);
  const maxA = Math.min(row1, col1);

  let pTwoTailed = 0;
  for (let x = minA; x <= maxA; x++) {
    const pX = hyperProb(x);
    if (pX <= pObs * (1 + 1e-7)) {
      pTwoTailed += pX;
    }
  }

  const pValue = Math.min(1.0, Math.max(0.00001, pTwoTailed));

  const oddsRatio = (b * c > 0) ? (a * d) / (b * c) : (a + 0.5) * (d + 0.5) / ((b + 0.5) * (c + 0.5));
  const se = Math.sqrt(1 / (a || 0.5) + 1 / (b || 0.5) + 1 / (c || 0.5) + 1 / (d || 0.5));
  const lnOR = Math.log(oddsRatio);
  const ci95Lower = Math.exp(lnOR - 1.96 * se);
  const ci95Upper = Math.exp(lnOR + 1.96 * se);

  const significant = pValue < alpha;
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;
  const apaString = `Fisher's exact test (two-tailed) indicated a ${
    significant ? 'statistically significant' : 'non-significant'
  } association (N = ${n}), ${pFormat}, Odds Ratio = ${oddsRatio.toFixed(2)}, 95% CI [${ci95Lower.toFixed(2)}, ${ci95Upper.toFixed(2)}].`;

  return {
    pValue: Math.round(pValue * 10000) / 10000,
    oddsRatio: Math.round(oddsRatio * 100) / 100,
    ci95Lower: Math.round(ci95Lower * 100) / 100,
    ci95Upper: Math.round(ci95Upper * 100) / 100,
    contingencyTable: [[a, b], [c, d]],
    significant,
    apaString,
  };
}

// ==========================================
// 8. CORRELATION & REGRESSION
// ==========================================

export interface CorrelationResult {
  coefficient: number;
  rSquared: number;
  tStatistic: number;
  pValue: number;
  degreesOfFreedom: number;
  ci95Lower: number;
  ci95Upper: number;
  method: 'pearson' | 'spearman';
  assumptions: AssumptionCheck[];
  significant: boolean;
  clinicalSignificance: string;
  apaString: string;
}

export function runCorrelation(
  x: number[],
  y: number[],
  method: 'pearson' | 'spearman' = 'pearson',
  alpha = 0.05
): CorrelationResult {
  const cleanPairs: [number, number][] = [];
  const minLen = Math.min(x.length, y.length);

  for (let i = 0; i < minLen; i++) {
    if (!isNaN(x[i]) && !isNaN(y[i])) {
      cleanPairs.push([x[i], y[i]]);
    }
  }

  const n = cleanPairs.length;
  const df = Math.max(1, n - 2);

  let r = 0;
  if (method === 'pearson') {
    r = ss.sampleCorrelation(
      cleanPairs.map((p) => p[0]),
      cleanPairs.map((p) => p[1])
    );
  } else {
    // Spearman rank correlation
    const rank = (arr: number[]) => {
      const sorted = arr.map((v, idx) => ({ v, idx })).sort((a, b) => a.v - b.v);
      const ranks = new Array(arr.length);
      for (let i = 0; i < sorted.length; i++) {
        ranks[sorted[i].idx] = i + 1;
      }
      return ranks;
    };
    const rx = rank(cleanPairs.map((p) => p[0]));
    const ry = rank(cleanPairs.map((p) => p[1]));
    r = ss.sampleCorrelation(rx, ry);
  }

  if (isNaN(r)) r = 0;

  const t = Math.abs(r) >= 1 ? 999 : (r * Math.sqrt(df)) / Math.sqrt(Math.max(1e-12, 1 - r * r));
  const cdf = studentTCDF(Math.abs(t), df);
  const pValue = Math.max(0.00001, Math.min(1.0, 2 * (1 - cdf)));

  // Fisher Z transform for 95% CI
  const rBounded = Math.max(-0.9999, Math.min(0.9999, r));
  const z = 0.5 * Math.log((1 + rBounded) / (1 - rBounded));
  const seZ = n > 3 ? 1 / Math.sqrt(n - 3) : 1;
  const zLower = z - 1.96 * seZ;
  const zUpper = z + 1.96 * seZ;
  const ciLower = (Math.exp(2 * zLower) - 1) / (Math.exp(2 * zLower) + 1);
  const ciUpper = (Math.exp(2 * zUpper) - 1) / (Math.exp(2 * zUpper) + 1);

  const significant = pValue < alpha;
  const effectClass = classifyEffectSize('pearson_r', r);
  const symbol = method === 'pearson' ? 'r' : 'r_s';
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;

  const assumptions: AssumptionCheck[] = [
    checkNormality(cleanPairs.map((p) => p[0])),
    checkNormality(cleanPairs.map((p) => p[1])),
  ];

  const apaString = `A ${method} correlation demonstrated a ${
    significant ? 'statistically significant' : 'non-significant'
  } association, ${symbol}(${df}) = ${r.toFixed(2)}, ${pFormat}, 95% CI [${ciLower.toFixed(2)}, ${ciUpper.toFixed(2)}]. ${effectClass.clinicalNotes}`;

  return {
    coefficient: Math.round(r * 1000) / 1000,
    rSquared: Math.round(r * r * 1000) / 1000,
    tStatistic: Math.round(t * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    degreesOfFreedom: df,
    ci95Lower: Math.round(ciLower * 1000) / 1000,
    ci95Upper: Math.round(ciUpper * 1000) / 1000,
    method,
    assumptions,
    significant,
    clinicalSignificance: effectClass.clinicalNotes,
    apaString,
  };
}

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  adjustedRSquared: number;
  stdError: number;
  fStatistic: number;
  pValue: number;
  equation: string;
  residuals: { x: number; y: number; predicted: number; residual: number }[];
  assumptions: AssumptionCheck[];
  significant: boolean;
  apaString: string;
}

export function runLinearRegression(x: number[], y: number[], alpha = 0.05): LinearRegressionResult {
  const points: [number, number][] = [];
  const minLen = Math.min(x.length, y.length);
  for (let i = 0; i < minLen; i++) {
    if (!isNaN(x[i]) && !isNaN(y[i])) {
      points.push([x[i], y[i]]);
    }
  }

  const line = ss.linearRegression(points);
  const lineFunc = ss.linearRegressionLine(line);
  const r2 = Math.max(0, ss.rSquared(points, lineFunc));
  const n = points.length;
  const df = Math.max(1, n - 2);

  const residuals = points.map(([px, py]) => {
    const predicted = lineFunc(px);
    return {
      x: px,
      y: py,
      predicted: Math.round(predicted * 1000) / 1000,
      residual: Math.round((py - predicted) * 1000) / 1000,
    };
  });

  const ssRes = residuals.reduce((acc, r) => acc + r.residual * r.residual, 0);
  const se = df > 0 ? Math.sqrt(ssRes / df) : 0;
  const adjR2 = df > 0 ? 1 - ((1 - r2) * (n - 1)) / df : r2;

  const f = 1 - r2 <= 1e-12 ? 999 : (r2 * df) / (1 - r2);
  const pValue = Math.max(0.00001, Math.min(1.0, 1 - fDistCDF(f, 1, df)));
  const significant = pValue < alpha;

  const sign = line.b >= 0 ? '+' : '-';
  const equation = `y = ${line.m.toFixed(3)}x ${sign} ${Math.abs(line.b).toFixed(3)}`;
  const pFormat = pValue < 0.001 ? 'p < .001' : `p = ${pValue.toFixed(3)}`;

  // Assumptions on residuals
  const resVals = residuals.map((r) => r.residual);
  const assumptions: AssumptionCheck[] = [
    checkNormality(resVals),
  ];

  const apaString = `A simple linear regression was calculated to predict y based on x (F(1, ${df}) = ${f.toFixed(2)}, ${pFormat}), with an R² of ${r2.toFixed(3)} and residual SE = ${se.toFixed(3)}.`;

  return {
    slope: Math.round(line.m * 10000) / 10000,
    intercept: Math.round(line.b * 10000) / 10000,
    rSquared: Math.round(r2 * 1000) / 1000,
    adjustedRSquared: Math.round(adjR2 * 1000) / 1000,
    stdError: Math.round(se * 1000) / 1000,
    fStatistic: Math.round(f * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    equation,
    residuals,
    assumptions,
    significant,
    apaString,
  };
}

export interface MultipleLinearRegressionResult {
  coefficients: {
    feature: string;
    coefficient: number;
    stdError: number;
    tStatistic: number;
    pValue: number;
    ci95Lower: number;
    ci95Upper: number;
  }[];
  intercept: number;
  rSquared: number;
  adjustedRSquared: number;
  fStatistic: number;
  pValue: number;
  degreesOfFreedom: [number, number]; // [dfModel, dfRes]
  significant: boolean;
  apaString: string;
}

export function runMultipleLinearRegression(
  X: number[][],
  y: number[],
  featureNames: string[],
  alpha = 0.05
): MultipleLinearRegressionResult {
  const n = X.length;
  const p = featureNames.length;
  if (n <= p + 1) {
    throw new Error(`Insufficient sample size (N = ${n}) for ${p} predictors. Must have N > p + 1.`);
  }

  // Construct design matrix with intercept column of 1s
  const designData = X.map((row) => [1, ...row]);
  const Xmat = new Matrix(designData);
  const Ymat = Matrix.columnVector(y);

  // OLS: beta = (X^T X)^(-1) X^T Y
  const Xt = Xmat.transpose();
  const XtX = Xt.mmul(Xmat);
  const XtX_inv = inverse(XtX);
  const beta = XtX_inv.mmul(Xt).mmul(Ymat);

  const yPred = Xmat.mmul(beta);
  const e = Ymat.clone().sub(yPred);

  const ssRes = e.transpose().mmul(e).get(0, 0);
  const yMean = ss.mean(y);
  let ssTot = 0;
  for (let i = 0; i < n; i++) ssTot += Math.pow(y[i] - yMean, 2);

  const dfRes = n - p - 1;
  const dfModel = p;
  const s2 = dfRes > 0 ? ssRes / dfRes : 0;
  const covBeta = XtX_inv.clone().mul(s2);

  const r2 = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;
  const adjR2 = dfRes > 0 ? 1 - ((1 - r2) * (n - 1)) / dfRes : r2;

  const msModel = dfModel > 0 ? (ssTot - ssRes) / dfModel : 0;
  const f = s2 > 0 ? msModel / s2 : 0;
  const pValModel = Math.max(0.00001, Math.min(1.0, 1 - fDistCDF(f, dfModel, dfRes)));

  const coefficients: MultipleLinearRegressionResult['coefficients'] = [];
  const intercept = beta.get(0, 0);

  for (let j = 1; j <= p; j++) {
    const b = beta.get(j, 0);
    const se = Math.sqrt(Math.max(1e-12, covBeta.get(j, j)));
    const t = se > 0 ? b / se : 0;
    const pVal = 2 * (1 - studentTCDF(Math.abs(t), dfRes));
    coefficients.push({
      feature: featureNames[j - 1],
      coefficient: Math.round(b * 1000) / 1000,
      stdError: Math.round(se * 1000) / 1000,
      tStatistic: Math.round(t * 1000) / 1000,
      pValue: Math.round(pVal * 10000) / 10000,
      ci95Lower: Math.round((b - 1.96 * se) * 1000) / 1000,
      ci95Upper: Math.round((b + 1.96 * se) * 1000) / 1000,
    });
  }

  const pFormat = pValModel < 0.001 ? 'p < .001' : `p = ${pValModel.toFixed(3)}`;
  const apaString = `A multiple linear regression analysis was conducted with ${p} predictors. The overall model was ${
    pValModel < alpha ? 'statistically significant' : 'non-significant'
  }, F(${dfModel}, ${dfRes}) = ${f.toFixed(2)}, ${pFormat}, R² = ${r2.toFixed(3)}, Adjusted R² = ${adjR2.toFixed(3)}.`;

  return {
    coefficients,
    intercept: Math.round(intercept * 1000) / 1000,
    rSquared: Math.round(r2 * 1000) / 1000,
    adjustedRSquared: Math.round(adjR2 * 1000) / 1000,
    fStatistic: Math.round(f * 1000) / 1000,
    pValue: Math.round(pValModel * 10000) / 10000,
    degreesOfFreedom: [dfModel, dfRes],
    significant: pValModel < alpha,
    apaString,
  };
}

export interface LogisticRegressionStatsResult {
  coefficients: {
    feature: string;
    coefficient: number;
    stdError: number;
    zScore: number;
    pValue: number;
    oddsRatio: number;
    ci95Lower: number;
    ci95Upper: number;
  }[];
  intercept: number;
  logLikelihood: number;
  nullLogLikelihood: number;
  mcfaddenPseudoR2: number;
  aic: number;
  significant: boolean;
  apaString: string;
}

export function runLogisticRegressionStats(
  X: number[][],
  y: number[], // binary 0/1
  featureNames: string[],
  alpha = 0.05
): LogisticRegressionStatsResult {
  const n = X.length;
  const p = featureNames.length;
  if (n <= p + 1) {
    throw new Error(`Insufficient sample size (N = ${n}) for logistic regression.`);
  }

  // Iteratively Reweighted Least Squares (IRLS / Newton-Raphson)
  const designData = X.map((row) => [1, ...row]);
  let beta = Matrix.zeros(p + 1, 1);

  const maxIter = 25;
  for (let iter = 0; iter < maxIter; iter++) {
    const Xmat = new Matrix(designData);
    const eta = Xmat.mmul(beta);
    const pi = new Matrix(n, 1);
    for (let i = 0; i < n; i++) {
      const val = eta.get(i, 0);
      pi.set(i, 0, 1 / (1 + Math.exp(-Math.max(-25, Math.min(25, val)))));
    }

    // Weights matrix W = diag(pi * (1 - pi))
    const wDiag: number[] = [];
    for (let i = 0; i < n; i++) {
      const p_i = pi.get(i, 0);
      wDiag.push(Math.max(1e-6, p_i * (1 - p_i)));
    }
    const W = Matrix.diag(wDiag);

    // Score vector: X^T (y - pi)
    const yMat = Matrix.columnVector(y);
    const diff = yMat.clone().sub(pi);
    const score = Xmat.transpose().mmul(diff);

    // Hessian: -X^T W X
    const XtW = Xmat.transpose().mmul(W);
    const info = XtW.mmul(Xmat);

    try {
      const infoInv = inverse(info);
      const delta = infoInv.mmul(score);
      beta.add(delta);

      // Check convergence
      let maxDelta = 0;
      for (let i = 0; i <= p; i++) {
        maxDelta = Math.max(maxDelta, Math.abs(delta.get(i, 0)));
      }
      if (maxDelta < 1e-5) break;
    } catch {
      break;
    }
  }

  // Final variance covariance matrix: Info^(-1)
  const Xmat = new Matrix(designData);
  const eta = Xmat.mmul(beta);
  const pi = new Matrix(n, 1);
  for (let i = 0; i < n; i++) {
    const val = eta.get(i, 0);
    pi.set(i, 0, 1 / (1 + Math.exp(-Math.max(-25, Math.min(25, val)))));
  }
  const wDiag: number[] = [];
  let logLik = 0;
  for (let i = 0; i < n; i++) {
    const p_i = Math.max(1e-12, Math.min(1 - 1e-12, pi.get(i, 0)));
    wDiag.push(p_i * (1 - p_i));
    logLik += y[i] * Math.log(p_i) + (1 - y[i]) * Math.log(1 - p_i);
  }

  // Null model log-likelihood
  const pNull = ss.mean(y);
  let nullLogLik = 0;
  for (let i = 0; i < n; i++) {
    nullLogLik += y[i] * Math.log(pNull) + (1 - y[i]) * Math.log(1 - pNull);
  }

  const mcfaddenR2 = nullLogLik !== 0 ? Math.max(0, 1 - logLik / nullLogLik) : 0;
  const aic = 2 * (p + 1) - 2 * logLik;

  const W = Matrix.diag(wDiag);
  let covBeta: Matrix;
  try {
    covBeta = inverse(Xmat.transpose().mmul(W).mmul(Xmat));
  } catch {
    covBeta = Matrix.eye(p + 1, p + 1);
  }

  const coefficients: LogisticRegressionStatsResult['coefficients'] = [];
  const intercept = beta.get(0, 0);

  for (let j = 1; j <= p; j++) {
    const b = beta.get(j, 0);
    const se = Math.sqrt(Math.max(1e-12, covBeta.get(j, j)));
    const z = se > 0 ? b / se : 0;
    const pVal = 2 * (1 - normalCDF(Math.abs(z)));
    const or = Math.exp(Math.max(-10, Math.min(10, b)));
    const ciLower = Math.exp(b - 1.96 * se);
    const ciUpper = Math.exp(b + 1.96 * se);

    coefficients.push({
      feature: featureNames[j - 1],
      coefficient: Math.round(b * 1000) / 1000,
      stdError: Math.round(se * 1000) / 1000,
      zScore: Math.round(z * 1000) / 1000,
      pValue: Math.round(pVal * 10000) / 10000,
      oddsRatio: Math.round(or * 100) / 100,
      ci95Lower: Math.round(ciLower * 100) / 100,
      ci95Upper: Math.round(ciUpper * 100) / 100,
    });
  }

  const lrChiSq = 2 * (logLik - nullLogLik);
  const lrP = Math.max(0.00001, Math.min(1.0, 1 - chiSquareCDF(lrChiSq, p)));
  const significant = lrP < alpha;

  const pFormat = lrP < 0.001 ? 'p < .001' : `p = ${lrP.toFixed(3)}`;
  const apaString = `A binary logistic regression model with ${p} predictors was evaluated. The model omnibus test was ${
    significant ? 'statistically significant' : 'non-significant'
  }, χ²(${p}) = ${lrChiSq.toFixed(2)}, ${pFormat}, McFadden's pseudo-R² = ${mcfaddenR2.toFixed(3)}, AIC = ${aic.toFixed(1)}.`;

  return {
    coefficients,
    intercept: Math.round(intercept * 1000) / 1000,
    logLikelihood: Math.round(logLik * 10) / 10,
    nullLogLikelihood: Math.round(nullLogLik * 10) / 10,
    mcfaddenPseudoR2: Math.round(mcfaddenR2 * 1000) / 1000,
    aic: Math.round(aic * 10) / 10,
    significant,
    apaString,
  };
}

// ==========================================
// 9. STATISTICAL TEST RECOMMENDATION ENGINE
// ==========================================

export interface AnalysisRecommendation {
  testType: string;
  testName: string;
  reason: string;
  assumptions: string[];
  recommendedChart: string;
}

export function recommendStatisticalAnalysis(
  var1Type: 'numerical' | 'categorical' | 'binary' | 'date' | 'text',
  var2Type?: 'numerical' | 'categorical' | 'binary' | 'date' | 'text',
  numCategoriesVar1 = 0,
  numCategoriesVar2 = 0
): AnalysisRecommendation {
  if (!var2Type) {
    if (var1Type === 'numerical') {
      return {
        testType: 'descriptive',
        testName: 'Descriptive Statistics & Normality Check',
        reason: 'Recommended for single continuous variable to evaluate central tendency, dispersion, skewness and distribution normality.',
        assumptions: ['Continuous or interval scale', 'Independent observations'],
        recommendedChart: 'histogram_kde',
      };
    } else {
      return {
        testType: 'frequency',
        testName: 'Categorical Frequency & Goodness of Fit',
        reason: 'Recommended for evaluating category distributions and proportions.',
        assumptions: ['Discrete mutually exclusive categories'],
        recommendedChart: 'bar',
      };
    }
  }

  // Two numerical variables
  if (var1Type === 'numerical' && var2Type === 'numerical') {
    return {
      testType: 'pearson_corr',
      testName: 'Pearson Correlation & Linear Regression',
      reason: 'Both variables are continuous numerical. Use Pearson correlation to evaluate linear relationship strength and OLS regression for predictive modeling.',
      assumptions: ['Linearity between variables', 'Bivariate normality', 'Absence of severe outliers'],
      recommendedChart: 'scatter_regression',
    };
  }

  // One categorical/binary + One numerical
  if (
    (var1Type === 'binary' && var2Type === 'numerical') ||
    (var1Type === 'numerical' && var2Type === 'binary') ||
    (var1Type === 'categorical' && numCategoriesVar1 === 2 && var2Type === 'numerical') ||
    (var2Type === 'categorical' && numCategoriesVar2 === 2 && var1Type === 'numerical')
  ) {
    return {
      testType: 'welch_ttest',
      testName: 'Welch’s Independent Two-Sample t-test',
      reason: 'Comparing a continuous numerical metric across two independent cohorts (e.g., Control vs Treated). Welch’s formulation protects against unequal variances.',
      assumptions: ['Normally distributed dependent variable in each group', 'Independent observations between cohorts'],
      recommendedChart: 'box_jitter',
    };
  }

  // One categorical with >2 groups + One numerical
  if (
    (var1Type === 'categorical' && var2Type === 'numerical') ||
    (var2Type === 'categorical' && var1Type === 'numerical')
  ) {
    return {
      testType: 'anova_oneway',
      testName: 'One-Way Analysis of Variance (ANOVA)',
      reason: 'Comparing a continuous outcome metric across 3 or more experimental cohorts, with Tukey HSD or Bonferroni post-hoc corrections.',
      assumptions: ['Normally distributed residuals', 'Homogeneity of variances (Levene test)', 'Independent observations'],
      recommendedChart: 'violin',
    };
  }

  // Two categorical / binary variables
  if (
    (var1Type === 'categorical' || var1Type === 'binary') &&
    (var2Type === 'categorical' || var2Type === 'binary')
  ) {
    return {
      testType: 'chi_square',
      testName: 'Chi-Square Test of Independence',
      reason: 'Both variables are categorical/binary. Evaluates whether there is a statistically significant association between the two factors.',
      assumptions: ['Expected cell frequencies ≥ 5 in at least 80% of cells', 'Independent observations'],
      recommendedChart: 'heatmap',
    };
  }

  return {
    testType: 'descriptive',
    testName: 'Descriptive Comparison',
    reason: 'Standard descriptive summary across available variables.',
    assumptions: [],
    recommendedChart: 'scatter_regression',
  };
}
