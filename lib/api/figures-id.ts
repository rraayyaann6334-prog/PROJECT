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
        dataset: { select: { id: true, name: true } },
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
        chartType: body.chartType,
        journalPreset: body.journalPreset,
        colorPalette: body.colorPalette,
        columnMappings: body.columnMappings ? JSON.stringify(body.columnMappings) : undefined,
        figureConfig: body.figureConfig ? JSON.stringify(body.figureConfig) : undefined,
        svgContent: body.svgContent,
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
    await prisma.scientificFigure.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

