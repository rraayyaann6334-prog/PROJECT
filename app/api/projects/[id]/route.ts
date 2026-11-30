import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { deleteDatasetFile } from '@/lib/local-storage';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        datasets: {
          orderBy: { createdAt: 'desc' },
        },
        analyses: {
          orderBy: { createdAt: 'desc' },
        },
        figures: {
          orderBy: { createdAt: 'desc' },
        },
        mlModels: {
          orderBy: { createdAt: 'desc' },
        },
        reports: {
          orderBy: { createdAt: 'desc' },
        },
        auditLogs: {
          take: 20,
          orderBy: { timestamp: 'desc' },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json(project);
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

    const updated = await prisma.project.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        fieldOfStudy: body.fieldOfStudy,
        targetJournal: body.targetJournal,
        tags: body.tags ? JSON.stringify(body.tags) : undefined,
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
    const datasets = await prisma.dataset.findMany({
      where: { projectId: id },
      select: { id: true },
    });

    // Clean up filesystem files
    for (const d of datasets) {
      deleteDatasetFile(d.id);
    }

    await prisma.project.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

