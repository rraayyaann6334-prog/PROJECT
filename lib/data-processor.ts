import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import * as ss from 'simple-statistics';

export type ColumnType = 'numerical' | 'categorical' | 'binary' | 'date' | 'text';

export interface ColumnMetadata {
  name: string;
  type: ColumnType;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  sampleValues: (string | number | boolean | null)[];
  // Numerical stats
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  mode?: number;
  std?: number;
  variance?: number;
  sem?: number;
  q25?: number;
  q75?: number;
  iqr?: number;
  skewness?: number;
  kurtosis?: number;
  outlierCount?: number;
  // Categorical stats
  topCategories?: { value: string; count: number; percentage: number; cumulativePercentage?: number }[];
}

export interface DataQualityReport {
  totalRows: number;
  totalColumns: number;
  missingValueRate: number; // percentage
  duplicateRowsCount: number;
  columnsWithMissing: string[];
  totalOutliersDetected: number;
  qualityScore: number; // 0 - 100
  warnings: string[];
}

export interface ParseResult {
  data: Record<string, any>[];
  columns: ColumnMetadata[];
  qualityReport: DataQualityReport;
  rowCount: number;
  columnCount: number;
}

export function parseCSVString(csvContent: string): Record<string, any>[] {
  const result = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: true,
  });
  return (result.data as Record<string, any>[]).filter((row) =>
    Object.values(row).some((val) => val !== null && val !== undefined && val !== '')
  );
}

export function parseExcelBuffer(buffer: Buffer): Record<string, any>[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null });
  return jsonData as Record<string, any>[];
}

export function detectColumnType(values: any[]): ColumnType {
  const nonNulls = values.filter((v) => v !== null && v !== undefined && v !== '');
  if (nonNulls.length === 0) return 'text';

  // Check binary
  const uniqueSet = new Set(nonNulls.map((v) => String(v).trim().toLowerCase()));
  if (uniqueSet.size === 2) {
    const list = Array.from(uniqueSet);
    const binaryPairs = [
      ['0', '1'],
      ['true', 'false'],
      ['yes', 'no'],
      ['y', 'n'],
      ['male', 'female'],
      ['control', 'treated'],
      ['positive', 'negative'],
    ];
    for (const [a, b] of binaryPairs) {
      if ((list[0] === a && list[1] === b) || (list[0] === b && list[1] === a)) {
        return 'binary';
      }
    }
  }

  // Check numerical
  let numericCount = 0;
  for (const v of nonNulls) {
    if (typeof v === 'number' && !isNaN(v)) {
      numericCount++;
    } else if (typeof v === 'string') {
      const trimmed = v.trim();
      if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(trimmed)) {
        numericCount++;
      }
    }
  }
  if (numericCount / nonNulls.length >= 0.9) {
    return 'numerical';
  }

  // Check date
  let dateCount = 0;
  for (const v of nonNulls) {
    if (v instanceof Date) {
      dateCount++;
    } else if (typeof v === 'string') {
      const parsed = Date.parse(v);
      if (!isNaN(parsed) && (v.includes('-') || v.includes('/') || v.includes(':'))) {
        dateCount++;
      }
    }
  }
  if (dateCount / nonNulls.length >= 0.85) {
    return 'date';
  }

  // Low cardinality string -> categorical
  if (uniqueSet.size <= 25 || uniqueSet.size / nonNulls.length < 0.2) {
    return 'categorical';
  }

  return 'text';
}

export function inspectDataset(rows: Record<string, any>[]): {
  columns: ColumnMetadata[];
  qualityReport: DataQualityReport;
} {
  if (rows.length === 0) {
    return {
      columns: [],
      qualityReport: {
        totalRows: 0,
        totalColumns: 0,
        missingValueRate: 0,
        duplicateRowsCount: 0,
        columnsWithMissing: [],
        totalOutliersDetected: 0,
        qualityScore: 100,
        warnings: ['Dataset contains zero rows.'],
      },
    };
  }

  const colNames = Object.keys(rows[0]);
  const totalRows = rows.length;
  let totalMissingCells = 0;
  let totalCells = totalRows * colNames.length;
  let totalOutliers = 0;
  const columnsWithMissing: string[] = [];
  const warnings: string[] = [];

  const columns: ColumnMetadata[] = colNames.map((colName) => {
    const rawValues = rows.map((r) => r[colName]);
    const nonNulls = rawValues.filter((v) => v !== null && v !== undefined && v !== '');
    const missingCount = totalRows - nonNulls.length;
    const missingPercentage = totalRows > 0 ? (missingCount / totalRows) * 100 : 0;

    if (missingCount > 0) {
      totalMissingCells += missingCount;
      columnsWithMissing.push(colName);
    }

    const type = detectColumnType(rawValues);
    const uniqueValues = Array.from(new Set(nonNulls));
    const sampleValues = nonNulls.slice(0, 5);

    const meta: ColumnMetadata = {
      name: colName,
      type,
      missingCount,
      missingPercentage: Math.round(missingPercentage * 100) / 100,
      uniqueCount: uniqueValues.length,
      sampleValues,
    };

    if (type === 'numerical') {
      const numVals = nonNulls
        .map((v) => (typeof v === 'number' ? v : parseFloat(String(v))))
        .filter((v) => !isNaN(v))
        .sort((a, b) => a - b);

      if (numVals.length > 0) {
        meta.min = numVals[0];
        meta.max = numVals[numVals.length - 1];
        meta.mean = Math.round(ss.mean(numVals) * 10000) / 10000;
        meta.median = Math.round(ss.median(numVals) * 10000) / 10000;
        try {
          meta.mode = ss.mode(numVals);
        } catch {}

        meta.std = numVals.length > 1 ? Math.round(ss.standardDeviation(numVals) * 10000) / 10000 : 0;
        meta.variance = Math.round(Math.pow(meta.std, 2) * 10000) / 10000;
        meta.sem = numVals.length > 1 ? Math.round((meta.std / Math.sqrt(numVals.length)) * 10000) / 10000 : 0;
        meta.q25 = Math.round(ss.quantile(numVals, 0.25) * 10000) / 10000;
        meta.q75 = Math.round(ss.quantile(numVals, 0.75) * 10000) / 10000;
        meta.iqr = Math.round((meta.q75 - meta.q25) * 10000) / 10000;

        try {
          if (numVals.length >= 3) {
            meta.skewness = Math.round(ss.sampleSkewness(numVals) * 1000) / 1000;
          }
          if (numVals.length >= 4) {
            meta.kurtosis = Math.round(ss.sampleKurtosis(numVals) * 1000) / 1000;
          }
        } catch {}

        // Outlier detection using IQR (Tukey's fences)
        const iqr = (meta.q75 || 0) - (meta.q25 || 0);
        const lowerBound = (meta.q25 || 0) - 1.5 * iqr;
        const upperBound = (meta.q75 || 0) + 1.5 * iqr;
        const outliers = numVals.filter((v) => v < lowerBound || v > upperBound);
        meta.outlierCount = outliers.length;
        totalOutliers += outliers.length;

        if (outliers.length > 0) {
          warnings.push(`Column "${colName}" has ${outliers.length} statistical outliers detected via IQR rule.`);
        }
      }
    } else if (type === 'categorical' || type === 'binary') {
      const counts: Record<string, number> = {};
      for (const val of nonNulls) {
        const strVal = String(val);
        counts[strVal] = (counts[strVal] || 0) + 1;
      }
      let runningSum = 0;
      const sortedCats = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([val, count]) => {
          runningSum += count;
          const percentage = Math.round((count / nonNulls.length) * 1000) / 10;
          const cumulativePercentage = Math.round((runningSum / nonNulls.length) * 1000) / 10;
          return {
            value: val,
            count,
            percentage,
            cumulativePercentage,
          };
        });
      meta.topCategories = sortedCats;
    }

    if (missingPercentage > 15) {
      warnings.push(`Column "${colName}" has ${meta.missingPercentage}% missing values.`);
    }

    return meta;
  });

  // Calculate duplicate rows (sample up to 5,000 rows to bound memory overhead)
  const sampleForDuplicates = rows.length > 5000 ? rows.slice(0, 5000) : rows;
  const rowSignatures = new Set<string>();
  let duplicateRowsCount = 0;
  for (const row of sampleForDuplicates) {
    const sig = Object.values(row).join('|');
    if (rowSignatures.has(sig)) {
      duplicateRowsCount++;
    } else {
      rowSignatures.add(sig);
    }
  }

  if (rows.length > 5000 && duplicateRowsCount > 0) {
    duplicateRowsCount = Math.round((duplicateRowsCount / sampleForDuplicates.length) * rows.length);
  }

  if (duplicateRowsCount > 0) {
    warnings.push(`Found ~${duplicateRowsCount} duplicate rows in dataset.`);
  }

  // Cap warnings to top 25 items to prevent excessive metadata size
  const finalWarnings = warnings.length > 25
    ? [...warnings.slice(0, 25), `...and ${warnings.length - 25} more observations`]
    : warnings;

  // Calculate Quality Score (100 - penalties)
  const missingRate = totalCells > 0 ? (totalMissingCells / totalCells) * 100 : 0;
  const duplicateRate = totalRows > 0 ? (duplicateRowsCount / totalRows) * 100 : 0;
  let penalty = missingRate * 1.5 + duplicateRate * 2 + (totalOutliers / totalRows) * 10;
  const qualityScore = Math.max(10, Math.min(100, Math.round(100 - penalty)));

  const qualityReport: DataQualityReport = {
    totalRows,
    totalColumns: colNames.length,
    missingValueRate: Math.round(missingRate * 100) / 100,
    duplicateRowsCount,
    columnsWithMissing,
    totalOutliersDetected: totalOutliers,
    qualityScore,
    warnings: finalWarnings,
  };

  return { columns, qualityReport };
}

// Data Cleaning transformations
export interface CleaningStep {
  id: string;
  action:
    | 'impute_missing'
    | 'remove_outliers'
    | 'scale_column'
    | 'encode_category'
    | 'convert_type'
    | 'standardize_text'
    | 'drop_duplicates'
    | 'drop_column'
    | 'rename_column'
    | 'filter_rows';
  column?: string;
  params: Record<string, any>;
  description: string;
}

export function applyCleaningStep(
  rows: Record<string, any>[],
  step: CleaningStep
): Record<string, any>[] {
  const data = rows.map((row) => ({ ...row }));

  switch (step.action) {
    case 'drop_duplicates': {
      const subsetCols = step.params.columns && Array.isArray(step.params.columns) ? step.params.columns : null;
      const seen = new Set<string>();
      return data.filter((row: any) => {
        const key = subsetCols
          ? subsetCols.map((c: string) => String(row[c])).join('|')
          : Object.values(row).join('|');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    case 'drop_column': {
      if (!step.column) return data;
      return data.map((row: any) => {
        delete row[step.column!];
        return row;
      });
    }

    case 'rename_column': {
      if (!step.column || !step.params.newName) return data;
      const oldName = step.column;
      const newName = step.params.newName;
      return data.map((row: any) => {
        row[newName] = row[oldName];
        delete row[oldName];
        return row;
      });
    }

    case 'impute_missing': {
      if (!step.column) return data;
      const col = step.column;
      const method = step.params.method || 'median'; // 'mean', 'median', 'mode', 'drop_rows', 'constant', 'ffill'

      if (method === 'drop_rows') {
        return data.filter((r: any) => r[col] !== null && r[col] !== undefined && r[col] !== '');
      }

      if (method === 'ffill') {
        let lastKnownVal: any = null;
        return data.map((r: any) => {
          if (r[col] !== null && r[col] !== undefined && r[col] !== '') {
            lastKnownVal = r[col];
          } else if (lastKnownVal !== null) {
            r[col] = lastKnownVal;
          }
          return r;
        });
      }

      const validVals = data
        .map((r: any) => r[col])
        .filter((v: any) => v !== null && v !== undefined && v !== '');

      let fillVal: any = 0;
      if (method === 'mean') {
        const numVals = validVals.map(Number).filter((v: any) => !isNaN(v));
        fillVal = numVals.length > 0 ? Math.round(ss.mean(numVals) * 1000) / 1000 : 0;
      } else if (method === 'median') {
        const numVals = validVals.map(Number).filter((v: any) => !isNaN(v));
        fillVal = numVals.length > 0 ? Math.round(ss.median(numVals) * 1000) / 1000 : 0;
      } else if (method === 'mode') {
        if (validVals.length > 0) {
          const counts: Record<string, number> = {};
          validVals.forEach((v: any) => {
            counts[String(v)] = (counts[String(v)] || 0) + 1;
          });
          fillVal = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        }
      } else if (method === 'constant') {
        fillVal = step.params.constantValue ?? 0;
      }

      return data.map((r: any) => {
        if (r[col] === null || r[col] === undefined || r[col] === '') {
          r[col] = fillVal;
        }
        return r;
      });
    }

    case 'remove_outliers': {
      if (!step.column) return data;
      const col = step.column;
      const numVals = data
        .map((r: any) => Number(r[col]))
        .filter((v: any) => !isNaN(v))
        .sort((a: number, b: number) => a - b);

      if (numVals.length < 4) return data;

      const rule = step.params.rule || 'iqr'; // 'iqr' or 'z_score'
      let lower = 0;
      let upper = 0;

      if (rule === 'z_score') {
        const mean = ss.mean(numVals);
        const std = ss.standardDeviation(numVals) || 1;
        lower = mean - 3 * std;
        upper = mean + 3 * std;
      } else {
        const q25 = ss.quantile(numVals, 0.25);
        const q75 = ss.quantile(numVals, 0.75);
        const iqr = q75 - q25;
        lower = q25 - 1.5 * iqr;
        upper = q75 + 1.5 * iqr;
      }

      const treatment = step.params.treatment || 'filter'; // 'filter', 'cap', 'impute_mean'
      if (treatment === 'filter') {
        return data.filter((r: any) => {
          const val = Number(r[col]);
          if (isNaN(val)) return true;
          return val >= lower && val <= upper;
        });
      } else if (treatment === 'cap') {
        return data.map((r: any) => {
          const val = Number(r[col]);
          if (!isNaN(val)) {
            if (val < lower) r[col] = Math.round(lower * 1000) / 1000;
            else if (val > upper) r[col] = Math.round(upper * 1000) / 1000;
          }
          return r;
        });
      } else if (treatment === 'impute_mean') {
        const inliers = numVals.filter((v) => v >= lower && v <= upper);
        const inlierMean = inliers.length > 0 ? ss.mean(inliers) : 0;
        return data.map((r: any) => {
          const val = Number(r[col]);
          if (!isNaN(val) && (val < lower || val > upper)) {
            r[col] = Math.round(inlierMean * 1000) / 1000;
          }
          return r;
        });
      }
      return data;
    }

    case 'scale_column': {
      if (!step.column) return data;
      const col = step.column;
      const scaleType = step.params.type || 'z_score'; // 'z_score', 'min_max', 'robust'
      const numVals = data
        .map((r: any) => Number(r[col]))
        .filter((v: any) => !isNaN(v));

      if (numVals.length < 2) return data;

      if (scaleType === 'z_score') {
        const mean = ss.mean(numVals);
        const std = ss.standardDeviation(numVals) || 1;
        return data.map((r: any) => {
          const val = Number(r[col]);
          if (!isNaN(val)) {
            r[col] = Math.round(((val - mean) / std) * 10000) / 10000;
          }
          return r;
        });
      } else if (scaleType === 'min_max') {
        const min = ss.min(numVals);
        const max = ss.max(numVals);
        const range = max - min || 1;
        return data.map((r: any) => {
          const val = Number(r[col]);
          if (!isNaN(val)) {
            r[col] = Math.round(((val - min) / range) * 10000) / 10000;
          }
          return r;
        });
      } else if (scaleType === 'robust') {
        const sorted = [...numVals].sort((a, b) => a - b);
        const median = ss.median(sorted);
        const q25 = ss.quantile(sorted, 0.25);
        const q75 = ss.quantile(sorted, 0.75);
        const iqr = q75 - q25 || 1;
        return data.map((r: any) => {
          const val = Number(r[col]);
          if (!isNaN(val)) {
            r[col] = Math.round(((val - median) / iqr) * 10000) / 10000;
          }
          return r;
        });
      }
      return data;
    }

    case 'encode_category': {
      if (!step.column) return data;
      const col = step.column;
      const method = step.params.method || step.params.type || 'label'; // 'label' or 'one_hot'

      const uniqueVals = Array.from(new Set(data.map((r: any) => String(r[col] ?? '')))).sort();

      if (method === 'label') {
        const mapping: Record<string, number> = {};
        uniqueVals.forEach((val, idx) => {
          mapping[val] = idx;
        });
        return data.map((r: any) => {
          r[col] = mapping[String(r[col] ?? '')] ?? 0;
          return r;
        });
      } else if (method === 'one_hot') {
        return data.map((r: any) => {
          const curVal = String(r[col] ?? '');
          uniqueVals.forEach((uVal) => {
            const safeColName = `${col}_${uVal.replace(/[^a-zA-Z0-9]/g, '_')}`;
            r[safeColName] = curVal === uVal ? 1 : 0;
          });
          delete r[col];
          return r;
        });
      }
      return data;
    }

    case 'convert_type': {
      if (!step.column) return data;
      const col = step.column;
      const targetType = step.params.targetType || 'numeric'; // 'numeric', 'date', 'string'

      return data.map((r: any) => {
        const raw = r[col];
        if (raw === null || raw === undefined) return r;

        if (targetType === 'numeric') {
          const cleanStr = String(raw).replace(/[$,€£%]/g, '').trim();
          const parsed = parseFloat(cleanStr);
          r[col] = isNaN(parsed) ? null : parsed;
        } else if (targetType === 'date') {
          const parsed = Date.parse(String(raw));
          r[col] = isNaN(parsed) ? null : new Date(parsed).toISOString().split('T')[0];
        } else if (targetType === 'string') {
          r[col] = String(raw);
        }
        return r;
      });
    }

    case 'standardize_text': {
      if (!step.column) return data;
      const col = step.column;
      const operation = step.params.operation || 'trim_lower'; // 'trim', 'lower', 'upper', 'title', 'trim_lower'

      return data.map((r: any) => {
        let val = String(r[col] ?? '');
        if (operation === 'trim') val = val.trim();
        else if (operation === 'lower') val = val.toLowerCase();
        else if (operation === 'upper') val = val.toUpperCase();
        else if (operation === 'trim_lower') val = val.trim().toLowerCase();
        else if (operation === 'title') {
          val = val.trim().replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase());
        }
        r[col] = val;
        return r;
      });
    }

    case 'filter_rows': {
      if (!step.column) return data;
      const col = step.column;
      const operator = step.params.operator || 'equals';
      const operand = step.params.value;

      return data.filter((r: any) => {
        const val = r[col];
        if (operator === 'equals') return String(val) === String(operand);
        if (operator === 'not_equals') return String(val) !== String(operand);
        const numVal = Number(val);
        const numOperand = Number(operand);
        if (operator === 'greater_than') return numVal > numOperand;
        if (operator === 'less_than') return numVal < numOperand;
        if (operator === 'gte') return numVal >= numOperand;
        if (operator === 'lte') return numVal <= numOperand;
        if (operator === 'contains') return String(val).toLowerCase().includes(String(operand).toLowerCase());
        return true;
      });
    }

    default:
      return data;
  }
}

// Dataset Diff Comparison Utility
export interface DatasetComparison {
  rowsBefore: number;
  rowsAfter: number;
  rowsDelta: number;
  colsBefore: number;
  colsAfter: number;
  missingBefore: number;
  missingAfter: number;
  qualityBefore: number;
  qualityAfter: number;
  transformationsApplied: number;
}

export function compareDatasets(
  originalRows: Record<string, any>[],
  cleanedRows: Record<string, any>[],
  stepsCount = 0
): DatasetComparison {
  const qOrig = inspectDataset(originalRows).qualityReport;
  const qClean = inspectDataset(cleanedRows).qualityReport;

  const totalCellsOrig = originalRows.length * (originalRows[0] ? Object.keys(originalRows[0]).length : 0);
  const totalCellsClean = cleanedRows.length * (cleanedRows[0] ? Object.keys(cleanedRows[0]).length : 0);

  const missingOrig = Math.round((qOrig.missingValueRate / 100) * totalCellsOrig);
  const missingClean = Math.round((qClean.missingValueRate / 100) * totalCellsClean);

  return {
    rowsBefore: originalRows.length,
    rowsAfter: cleanedRows.length,
    rowsDelta: cleanedRows.length - originalRows.length,
    colsBefore: qOrig.totalColumns,
    colsAfter: qClean.totalColumns,
    missingBefore: missingOrig,
    missingAfter: missingClean,
    qualityBefore: qOrig.qualityScore,
    qualityAfter: qClean.qualityScore,
    transformationsApplied: stepsCount,
  };
}

