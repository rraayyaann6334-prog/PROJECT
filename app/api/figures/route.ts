import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    const figures = await prisma.scientificFigure.findMany({
      where: projectId ? { projectId } : undefined,
      orderBy: { updatedAt: 'desc' },
      include: {
        dataset: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(figures);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      projectId,
      datasetId,
      title,
      chartType,
      journalPreset = 'nature',
      colorPalette = 'viridis',
      columnMappings = {},
      figureConfig = {},
      svgContent,
    } = body;

    if (!projectId || !title || !chartType) {
      return NextResponse.json(
        { error: 'projectId, title, and chartType are required' },
        { status: 400 }
      );
    }

    const figure = await prisma.scientificFigure.create({
      data: {
        projectId,
        datasetId: datasetId || null,
        title,
        chartType,
        journalPreset,
        colorPalette,
        columnMappings: JSON.stringify(columnMappings),
        figureConfig: JSON.stringify(figureConfig),
        svgContent: svgContent || null,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        projectId,
        action: 'FIGURE_CREATED',
        entityType: 'ScientificFigure',
        entityId: figure.id,
        details: JSON.stringify({ title, chartType, journalPreset }),
      },
    });

    return NextResponse.json(figure, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

