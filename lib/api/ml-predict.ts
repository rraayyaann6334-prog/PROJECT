import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { predictSample, MLModelArtifact } from '@/lib/ml-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { modelId, inputValues = {} } = body;

    if (!modelId) {
      return NextResponse.json({ error: 'modelId is required' }, { status: 400 });
    }

    const modelRecord = await prisma.mlModel.findUnique({
      where: { id: modelId },
    });

    if (!modelRecord || !modelRecord.modelArtifact) {
      return NextResponse.json({ error: 'Model artifact not found' }, { status: 404 });
    }

    const artifact: MLModelArtifact = JSON.parse(modelRecord.modelArtifact);
    const result = predictSample(artifact, inputValues);

    return NextResponse.json({
      success: true,
      prediction: result.prediction,
      confidence: result.confidence,
      explanation: result.explanation,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

