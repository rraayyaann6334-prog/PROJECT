import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    const reports = await prisma.researchReport.findMany({
      where: projectId ? { projectId } : undefined,
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json(reports);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      projectId,
      title,
      authors = 'ResearchMate Investigator',
      affiliation = 'Local Computational Research Lab',
      abstract = '',
      sections = [],
      targetJournal = 'Nature',
    } = body;

    if (!projectId || !title) {
      return NextResponse.json({ error: 'projectId and title are required' }, { status: 400 });
    }

    const projectCheck = await ensureProjectExists(projectId);
    if (!projectCheck.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const report = await prisma.researchReport.create({
      data: {
        projectId,
        title,
        authors,
        affiliation,
        abstract,
        sections: JSON.stringify(sections),
        targetJournal,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        projectId,
        action: 'REPORT_CREATED',
        entityType: 'ResearchReport',
        entityId: report.id,
        details: JSON.stringify({ title, targetJournal }),
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

