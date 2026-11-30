import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';
import { readDatasetFile } from '@/lib/local-storage';
import {
  calculateDescriptive,
  runIndependentTTest,
  runPairedTTest,
  runOneWayANOVA,
  runRepeatedMeasuresANOVA,
  runMannWhitneyUTest,
  runWilcoxonSignedRank,
  runKruskalWallis,
  runChiSquareTest,
  runFisherExactTest,
  runCorrelation,
  runLinearRegression,
  runMultipleLinearRegression,
  runLogisticRegressionStats,
} from '@/lib/stats-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      projectId,
      datasetId,
      analysisType,
      columns = [],
      groupColumn,
      parameters = { alpha: 0.05, postHocMethod: 'tukey', equalVarAssumed: false },
      title,
      save = true,
    } = body;

    if (!datasetId) {
      return NextResponse.json({ error: 'datasetId is required' }, { status: 400 });
    }

    const rows = readDatasetFile(datasetId);
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Dataset is empty or file not found on disk' }, { status: 400 });
    }

    const alpha = parameters.alpha || 0.05;
    let results: any = {};
    let interpretation = '';

    switch (analysisType) {
      // 1. Descriptive Statistics
      case 'descriptive': {
        const col = columns[0];
        const vals = rows.map((r) => Number(r[col])).filter((v) => !isNaN(v));
        const desc = calculateDescriptive(vals);
        results = desc;
        interpretation = `Descriptive profile for ${col}: Mean = ${desc.mean}, Median = ${desc.median}, SD = ${desc.std}, IQR = ${desc.iqr}. 95% Confidence Interval for Mean: [${desc.ci95Lower}, ${desc.ci95Upper}].`;
        break;
      }

      // 2. Student's t-test (Equal Variance Assumed)
      case 'student_ttest': {
        const valueCol = columns[0];
        if (!groupColumn) {
          return NextResponse.json({ error: 'groupColumn is required for independent t-test' }, { status: 400 });
        }
        const groups = Array.from(new Set(rows.map((r) => String(r[groupColumn]))));
        if (groups.length < 2) {
          return NextResponse.json({ error: 'At least two distinct groups are required' }, { status: 400 });
        }
        const g1Vals = rows.filter((r) => String(r[groupColumn]) === groups[0]).map((r) => Number(r[valueCol]));
        const g2Vals = rows.filter((r) => String(r[groupColumn]) === groups[1]).map((r) => Number(r[valueCol]));

        const res = runIndependentTTest(g1Vals, g2Vals, true, alpha);
        results = { ...res, group1Name: groups[0], group2Name: groups[1] };
        interpretation = res.apaString;
        break;
      }

      // 3. Welch's t-test (Unequal Variance)
      case 'welch_ttest':
      case 'ttest_ind': {
        const valueCol = columns[0];
        if (!groupColumn) {
          return NextResponse.json({ error: 'groupColumn is required for independent t-test' }, { status: 400 });
        }
        const groups = Array.from(new Set(rows.map((r) => String(r[groupColumn]))));
        if (groups.length < 2) {
          return NextResponse.json({ error: 'At least two distinct groups are required' }, { status: 400 });
        }
        const g1Vals = rows.filter((r) => String(r[groupColumn]) === groups[0]).map((r) => Number(r[valueCol]));
        const g2Vals = rows.filter((r) => String(r[groupColumn]) === groups[1]).map((r) => Number(r[valueCol]));

        const res = runIndependentTTest(g1Vals, g2Vals, false, alpha);
        results = { ...res, group1Name: groups[0], group2Name: groups[1] };
        interpretation = res.apaString;
        break;
      }

      // 4. Paired Samples t-test
      case 'ttest_paired': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'Two continuous columns are required for paired t-test (Before & After)' }, { status: 400 });
        }
        const before = rows.map((r) => Number(r[columns[0]]));
        const after = rows.map((r) => Number(r[columns[1]]));
        const res = runPairedTTest(before, after, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 5. One-Way ANOVA with Post-Hoc
      case 'anova_oneway': {
        const valueCol = columns[0];
        if (!groupColumn) {
          return NextResponse.json({ error: 'groupColumn is required for ANOVA' }, { status: 400 });
        }
        const groupObj: Record<string, number[]> = {};
        rows.forEach((r) => {
          const g = String(r[groupColumn]);
          if (!groupObj[g]) groupObj[g] = [];
          const val = Number(r[valueCol]);
          if (!isNaN(val)) groupObj[g].push(val);
        });

        const postHocMethod = parameters.postHocMethod || 'tukey';
        const res = runOneWayANOVA(groupObj, alpha, postHocMethod);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 6. Repeated-Measures ANOVA
      case 'repeated_measures_anova': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'At least two repeated measurement columns are required' }, { status: 400 });
        }
        const matrix = rows
          .map((r) => columns.map((col: string) => Number(r[col])))
          .filter((row: number[]) => row.every((val) => !isNaN(val)));

        const res = runRepeatedMeasuresANOVA(matrix, columns, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 7. Mann-Whitney U Test
      case 'mann_whitney': {
        const valueCol = columns[0];
        if (!groupColumn) {
          return NextResponse.json({ error: 'groupColumn is required for Mann-Whitney U' }, { status: 400 });
        }
        const groups = Array.from(new Set(rows.map((r) => String(r[groupColumn]))));
        const g1Vals = rows.filter((r) => String(r[groupColumn]) === groups[0]).map((r) => Number(r[valueCol]));
        const g2Vals = rows.filter((r) => String(r[groupColumn]) === groups[1]).map((r) => Number(r[valueCol]));

        const res = runMannWhitneyUTest(g1Vals, g2Vals, alpha);
        results = { ...res, group1Name: groups[0], group2Name: groups[1] };
        interpretation = res.apaString;
        break;
      }

      // 8. Wilcoxon Signed-Rank Test
      case 'wilcoxon_signed_rank': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'Two continuous columns are required for paired Wilcoxon signed-rank' }, { status: 400 });
        }
        const before = rows.map((r) => Number(r[columns[0]]));
        const after = rows.map((r) => Number(r[columns[1]]));
        const res = runWilcoxonSignedRank(before, after, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 9. Kruskal-Wallis H Test
      case 'kruskal_wallis': {
        const valueCol = columns[0];
        if (!groupColumn) {
          return NextResponse.json({ error: 'groupColumn is required for Kruskal-Wallis' }, { status: 400 });
        }
        const groupObj: Record<string, number[]> = {};
        rows.forEach((r) => {
          const g = String(r[groupColumn]);
          if (!groupObj[g]) groupObj[g] = [];
          const val = Number(r[valueCol]);
          if (!isNaN(val)) groupObj[g].push(val);
        });

        const res = runKruskalWallis(groupObj, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 10. Chi-Square Test of Independence
      case 'chi_square': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'Two categorical columns are required for Chi-Square test' }, { status: 400 });
        }
        const colA = rows.map((r) => String(r[columns[0]] ?? ''));
        const colB = rows.map((r) => String(r[columns[1]] ?? ''));
        const res = runChiSquareTest(colA, colB, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 11. Fisher's Exact Test (2x2 Contingency)
      case 'fisher_exact': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'Two binary categorical columns are required for Fisher’s exact test' }, { status: 400 });
        }
        const colA = rows.map((r) => String(r[columns[0]] ?? ''));
        const colB = rows.map((r) => String(r[columns[1]] ?? ''));
        const rLabels = Array.from(new Set(colA)).slice(0, 2);
        const cLabels = Array.from(new Set(colB)).slice(0, 2);

        let a = 0, b = 0, c = 0, d = 0;
        for (let i = 0; i < rows.length; i++) {
          if (colA[i] === rLabels[0] && colB[i] === cLabels[0]) a++;
          else if (colA[i] === rLabels[0] && colB[i] === cLabels[1]) b++;
          else if (colA[i] === rLabels[1] && colB[i] === cLabels[0]) c++;
          else if (colA[i] === rLabels[1] && colB[i] === cLabels[1]) d++;
        }

        const res = runFisherExactTest(a, b, c, d, alpha);
        results = { ...res, labels: { rows: rLabels, cols: cLabels } };
        interpretation = res.apaString;
        break;
      }

      // 12. Pearson & Spearman Correlation
      case 'pearson_corr':
      case 'spearman_corr': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'Two numerical columns are required for correlation' }, { status: 400 });
        }
        const x = rows.map((r) => Number(r[columns[0]]));
        const y = rows.map((r) => Number(r[columns[1]]));
        const method = analysisType === 'spearman_corr' ? 'spearman' : 'pearson';
        const res = runCorrelation(x, y, method, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 13. Simple Linear Regression (OLS)
      case 'linear_regression': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'Two numerical columns (X predictor and Y outcome) are required' }, { status: 400 });
        }
        const x = rows.map((r) => Number(r[columns[0]]));
        const y = rows.map((r) => Number(r[columns[1]]));
        const res = runLinearRegression(x, y, alpha);
        results = res;
        interpretation = res.apaString;
        break;
      }

      // 14. Multiple Linear Regression (OLS)
      case 'multiple_linear_regression': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'At least one predictor and one dependent variable are required' }, { status: 400 });
        }
        const targetCol = columns[columns.length - 1]; // Last column is Y
        const predCols = columns.slice(0, columns.length - 1); // Earlier columns are X

        const cleanRows = rows.filter((r) =>
          columns.every((col: string) => r[col] !== null && r[col] !== undefined && !isNaN(Number(r[col])))
        );

        const X = cleanRows.map((r) => predCols.map((c: string) => Number(r[c])));
        const y = cleanRows.map((r) => Number(r[targetCol]));

        const res = runMultipleLinearRegression(X, y, predCols, alpha);
        results = { ...res, targetVariable: targetCol };
        interpretation = res.apaString;
        break;
      }

      // 15. Logistic Regression Stats
      case 'logistic_regression': {
        if (columns.length < 2) {
          return NextResponse.json({ error: 'At least one predictor and one binary outcome are required' }, { status: 400 });
        }
        const targetCol = columns[columns.length - 1];
        const predCols = columns.slice(0, columns.length - 1);

        const cleanRows = rows.filter((r) =>
          columns.every((col: string) => r[col] !== null && r[col] !== undefined)
        );

        // Map target to 0 and 1
        const targetVals = Array.from(new Set(cleanRows.map((r) => String(r[targetCol])))).sort();
        if (targetVals.length !== 2) {
          return NextResponse.json({ error: `Binary outcome required for logistic regression. Found ${targetVals.length} classes: ${targetVals.join(', ')}` }, { status: 400 });
        }

        const X = cleanRows.map((r) => predCols.map((c: string) => Number(r[c])));
        const y = cleanRows.map((r) => (String(r[targetCol]) === targetVals[1] ? 1 : 0));

        const res = runLogisticRegressionStats(X, y, predCols, alpha);
        results = { ...res, targetVariable: targetCol, classes: targetVals };
        interpretation = res.apaString;
        break;
      }

      default:
        return NextResponse.json({ error: `Unsupported analysis type: ${analysisType}` }, { status: 400 });
    }

    let savedRecord = null;
    if (save && projectId) {
      const projectCheck = await ensureProjectExists(projectId);
      if (!projectCheck.exists) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
      const dsExists = await prisma.dataset.findUnique({ where: { id: datasetId }, select: { id: true } });
      savedRecord = await prisma.statisticalAnalysis.create({
        data: {
          projectId,
          datasetId: dsExists ? datasetId : null,
          title: title || `${analysisType.toUpperCase().replace('_', ' ')} on ${columns.join(', ')}`,
          analysisType,
          selectedColumns: JSON.stringify(columns),
          groupColumn: groupColumn || null,
          parameters: JSON.stringify(parameters),
          results: JSON.stringify(results),
          interpretation,
        },
      });
    }

    return NextResponse.json({
      success: true,
      analysis: savedRecord,
      analysisType,
      results,
      interpretation,
    });
  } catch (error: any) {
    console.error('Error running statistical analysis:', error);
    return NextResponse.json({ error: error.message || 'Statistical computation failed' }, { status: 500 });
  }
}
