import { NextRequest, NextResponse } from 'next/server';
import { generateAllApplicableFigures } from '@/lib/auto-figures';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, datasetId, journalPreset = 'nature', colorPalette = 'grayscale' } = body || {};

    if (!projectId) {
      return NextResponse.json({ error: 'projectId is required' }, { status: 400 });
    }

    const summary = await generateAllApplicableFigures({
      projectId,
      datasetId,
      journalPreset,
      colorPalette,
    });

    return NextResponse.json(summary, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Auto figure generation failed' }, { status: 500 });
  }
}
