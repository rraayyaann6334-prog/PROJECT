import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const datasetId = searchParams.get('datasetId');

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (datasetId) where.datasetId = datasetId;

    const figures = await prisma.scientificFigure.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'asc' },
      include: {
        dataset: { select: { id: true, name: true, rowCount: true, columnCount: true } },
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
      mlModelId = null,
      title,
      caption = null,
      chartType,
      journalPreset = 'nature',
      colorPalette = 'grayscale',
      columnMappings = {},
      figureConfig = {},
      statisticsJson = {},
      validationJson = {},
      rendererVersion = '2.0.0',
      svgContent,
    } = body;

    if (!projectId || !title || !chartType) {
      return NextResponse.json(
        { error: 'projectId, title, and chartType are required' },
        { status: 400 }
      );
    }

    const projectCheck = await ensureProjectExists(projectId);
    if (!projectCheck.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    let validDatasetId: string | null = null;
    if (datasetId) {
      const dsExists = await prisma.dataset.findUnique({ where: { id: datasetId }, select: { id: true } });
      if (dsExists) validDatasetId = dsExists.id;
    }

    const figure = await prisma.scientificFigure.create({
      data: {
        projectId,
        datasetId: validDatasetId,
        mlModelId: mlModelId || null,
        title,
        caption,
        chartType,
        journalPreset,
        colorPalette,
        columnMappings: typeof columnMappings === 'string' ? columnMappings : JSON.stringify(columnMappings),
        figureConfig: typeof figureConfig === 'string' ? figureConfig : JSON.stringify(figureConfig),
        statisticsJson: typeof statisticsJson === 'string' ? statisticsJson : JSON.stringify(statisticsJson),
        validationJson: typeof validationJson === 'string' ? validationJson : JSON.stringify(validationJson),
        rendererVersion,
        svgContent: svgContent || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        projectId,
        action: 'FIGURE_CREATED',
        entityType: 'ScientificFigure',
        entityId: figure.id,
        details: JSON.stringify({ title, chartType, journalPreset, datasetId: validDatasetId, mlModelId }),
      },
    });

    return NextResponse.json(figure, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
