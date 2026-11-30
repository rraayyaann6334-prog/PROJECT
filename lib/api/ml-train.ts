import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';
import { readDatasetFile } from '@/lib/local-storage';
import {
  trainModel,
  crossValidateModel,
  runModelComparison,
  MLTaskType,
  MLAlgorithm,
} from '@/lib/ml-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      projectId,
      datasetId,
      name,
      taskType = 'classification' as MLTaskType,
      algorithm = 'logistic_regression' as MLAlgorithm,
      features = [],
      targetColumn,
      hyperparameters = {},
      runComparison = false,
      crossValidation = false,
      kFolds = 5,
    } = body;

    if (!projectId || !datasetId) {
      return NextResponse.json({ error: 'projectId and datasetId are required' }, { status: 400 });
    }

    if (!features || features.length === 0) {
      return NextResponse.json({ error: 'At least one feature column is required' }, { status: 400 });
    }

    if (taskType !== 'clustering' && !targetColumn) {
      return NextResponse.json({ error: 'targetColumn is required for supervised learning' }, { status: 400 });
    }

    const rows = readDatasetFile(datasetId);
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Dataset rows not found' }, { status: 400 });
    }

    // Benchmark comparison mode
    if (runComparison) {
      const leaderboard = runModelComparison(
        rows,
        taskType,
        features,
        targetColumn,
        hyperparameters.seed ?? 42
      );
      return NextResponse.json({
        success: true,
        leaderboard,
      });
    }

    const result = trainModel(
      rows,
      taskType,
      algorithm,
      features,
      targetColumn,
      hyperparameters
    );

    let cvResult = undefined;
    if (crossValidation && taskType !== 'clustering') {
      cvResult = crossValidateModel(
        rows,
        taskType,
        algorithm,
        features,
        targetColumn,
        kFolds,
        hyperparameters.seed ?? 42
      );
    }

    const combinedMetrics = {
      ...result.metrics,
      ...(cvResult ? { crossValidation: cvResult } : {}),
    };

    const projectCheck = await ensureProjectExists(projectId);
    if (!projectCheck.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const dsCheck = await prisma.dataset.findUnique({ where: { id: datasetId }, select: { id: true } });
    if (!dsCheck) {
      return NextResponse.json({ error: 'Dataset metadata not found. Please re-open or re-upload dataset.' }, { status: 404 });
    }

    const modelRecord = await prisma.mlModel.create({
      data: {
        projectId,
        datasetId,
        name: name || `${algorithm.toUpperCase()} (${taskType})`,
        taskType,
        algorithm,
        features: JSON.stringify(features),
        targetColumn: targetColumn || null,
        hyperparameters: JSON.stringify({ ...hyperparameters, crossValidation, kFolds }),
        metrics: JSON.stringify(combinedMetrics),
        featureImportance: JSON.stringify(result.featureImportance),
        modelArtifact: JSON.stringify(result.artifact),
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        projectId,
        action: 'MODEL_TRAINED',
        entityType: 'MLModel',
        entityId: modelRecord.id,
        details: JSON.stringify({ algorithm, taskType, featuresCount: features.length }),
      },
    });

    return NextResponse.json({
      success: true,
      model: modelRecord,
      metrics: combinedMetrics,
      featureImportance: result.featureImportance,
      trainSize: result.trainSize,
      testSize: result.testSize,
      crossValidation: cvResult,
    });
  } catch (error: any) {
    console.error('ML train error:', error);
    return NextResponse.json({ error: error.message || 'Model training failed' }, { status: 500 });
  }
}

