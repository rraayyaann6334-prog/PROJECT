import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const report = await prisma.researchReport.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            fieldOfStudy: true,
            targetJournal: true,
            showAuthorEmail: true,
            authors: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    return NextResponse.json(report);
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

    const updated = await prisma.researchReport.update({
      where: { id },
      data: {
        title: body.title,
        authors: body.authors,
        affiliation: body.affiliation,
        authorsJson: body.authorsJson ? JSON.stringify(body.authorsJson) : undefined,
        abstract: body.abstract,
        sections: body.sections ? JSON.stringify(body.sections) : undefined,
        targetJournal: body.targetJournal,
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
    await prisma.researchReport.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

