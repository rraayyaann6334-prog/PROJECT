import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const figure = await prisma.scientificFigure.findUnique({
      where: { id },
      include: {
        dataset: { select: { id: true, name: true, rowCount: true, columnCount: true } },
      },
    });

    if (!figure) {
      return NextResponse.json({ error: 'Figure not found' }, { status: 404 });
    }

    return NextResponse.json(figure);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const updated = await prisma.scientificFigure.update({
      where: { id },
      data: {
        title: body.title,
        caption: body.caption !== undefined ? body.caption : undefined,
        mlModelId: body.mlModelId !== undefined ? body.mlModelId : undefined,
        chartType: body.chartType,
        journalPreset: body.journalPreset,
        colorPalette: body.colorPalette,
        columnMappings: body.columnMappings
          ? typeof body.columnMappings === 'string'
            ? body.columnMappings
            : JSON.stringify(body.columnMappings)
          : undefined,
        figureConfig: body.figureConfig
          ? typeof body.figureConfig === 'string'
            ? body.figureConfig
            : JSON.stringify(body.figureConfig)
          : undefined,
        statisticsJson: body.statisticsJson
          ? typeof body.statisticsJson === 'string'
            ? body.statisticsJson
            : JSON.stringify(body.statisticsJson)
          : undefined,
        validationJson: body.validationJson
          ? typeof body.validationJson === 'string'
            ? body.validationJson
            : JSON.stringify(body.validationJson)
          : undefined,
        rendererVersion: body.rendererVersion || '2.0.0',
        svgContent: body.svgContent,
      },
    });

    await prisma.auditLog.create({
      data: {
        projectId: updated.projectId,
        action: 'FIGURE_UPDATED',
        entityType: 'ScientificFigure',
        entityId: updated.id,
        details: JSON.stringify({ title: updated.title, chartType: updated.chartType }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.scientificFigure.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Figure not found' }, { status: 404 });
    }
    await prisma.scientificFigure.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        projectId: existing.projectId,
        action: 'FIGURE_DELETED',
        entityType: 'ScientificFigure',
        entityId: id,
        details: JSON.stringify({ title: existing.title }),
      },
    });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
