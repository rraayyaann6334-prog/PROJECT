import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';
import { formatAuthorAffiliations, normalizeAuthorList } from '@/lib/author-utils';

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
      authors,
      affiliation,
      authorsJson,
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

    const projectRecord = await prisma.project.findUnique({
      where: { id: projectId },
      include: { authors: { orderBy: { sortOrder: 'asc' } } },
    });

    const structured =
      Array.isArray(authorsJson) && authorsJson.length > 0
        ? normalizeAuthorList(authorsJson)
        : normalizeAuthorList(projectRecord?.authors || []);
    const formatted = formatAuthorAffiliations(structured, {
      showEmail: projectRecord?.showAuthorEmail ?? true,
    });

    const finalAuthors = authors !== undefined ? String(authors) : formatted.plainAuthorsText;
    const finalAffiliation =
      affiliation !== undefined ? String(affiliation) : formatted.plainAffiliationsText;

    const report = await prisma.researchReport.create({
      data: {
        projectId,
        title,
        authors: finalAuthors,
        affiliation: finalAffiliation,
        authorsJson: JSON.stringify(structured),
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

