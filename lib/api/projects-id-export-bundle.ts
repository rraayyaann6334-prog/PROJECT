import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { readDatasetFile } from '@/lib/local-storage';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        authors: {
          orderBy: { sortOrder: 'asc' },
        },
        datasets: true,
        analyses: true,
        figures: true,
        mlModels: true,
        reports: true,
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const compact = req.nextUrl.searchParams.get('compact') === '1';

    // Attach dataset raw data (capped cleanly when syncing compact serverless snapshots)
    const datasetsWithData = project.datasets.map((d) => ({
      ...d,
      rows: compact ? readDatasetFile(d.id, 2000, 120000) : readDatasetFile(d.id),
    }));

    const bundle = {
      exportVersion: '1.0',
      exportedAt: new Date().toISOString(),
      project: {
        ...project,
        datasets: datasetsWithData,
      },
    };

    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="researchmate_project_${project.title.replace(/[^a-zA-Z0-9]/g, '_')}.json"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

