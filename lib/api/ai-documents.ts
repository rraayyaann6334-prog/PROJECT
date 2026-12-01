import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';
import { indexDocumentBuffer, searchDocumentsHybrid } from '@/lib/document-engine';

const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx', 'doc', 'txt', 'md', 'csv', 'xlsx', 'xls', 'json']);

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const q = searchParams.get('q')?.trim();

    if (q) {
      const searchResult = await searchDocumentsHybrid({
        query: q,
        projectId,
        topK: 8,
      });
      return NextResponse.json(searchResult);
    }

    const documents = await prisma.document.findMany({
      where: projectId ? { projectId } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { chunks: true } },
      },
    });

    return NextResponse.json(documents);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const projectId = (formData.get('projectId') as string) || null;
    const conversationId = (formData.get('conversationId') as string) || null;

    if (!file) {
      return NextResponse.json({ error: 'No document file uploaded' }, { status: 400 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `Unsupported file type ".${ext}". Supported formats: PDF, DOCX, DOC, TXT, MD, CSV, XLSX, XLS, JSON.`,
        },
        { status: 400 }
      );
    }

    const maxBytes = process.env.VERCEL === '1' ? 4 * 1024 * 1024 : 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          error: `Document size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds maximum upload limit (${
            process.env.VERCEL === '1' ? '4 MB on Vercel' : '25 MB locally'
          }).`,
        },
        { status: 400 }
      );
    }

    let validProjectId: string | null = null;
    if (projectId) {
      const check = await ensureProjectExists(projectId);
      if (check.exists) validProjectId = projectId;
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const indexed = await indexDocumentBuffer({
      buffer,
      filename: file.name,
      projectId: validProjectId,
      conversationId,
    });

    return NextResponse.json(
      {
        success: true,
        document: indexed.document,
        chunkCount: indexed.chunkCount,
        pageCount: indexed.pageCount,
        metadata: indexed.metadata,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Document indexing error:', error);
    return NextResponse.json({ error: error.message || 'Document indexing failed' }, { status: 500 });
  }
}

export async function deleteDocumentById(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
