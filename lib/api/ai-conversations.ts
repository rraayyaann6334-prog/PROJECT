import { NextRequest, NextResponse } from 'next/server';
import prisma, { ensureProjectExists } from '@/lib/db';
import { getOpenAIConfig } from '@/lib/scientific-inference';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const q = searchParams.get('q')?.trim().toLowerCase() || '';

    const conversations = await prisma.aiConversation.findMany({
      where: projectId ? { projectId } : undefined,
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 3,
          select: { id: true, role: true, content: true, createdAt: true },
        },
        _count: { select: { messages: true } },
      },
      take: 60,
    });

    const filtered = q
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.content.toLowerCase().includes(q))
        )
      : conversations;

    return NextResponse.json(filtered);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const defaultModel = getOpenAIConfig().model;
    const { title = 'New Research Chat', mode = 'researchmate', projectId, datasetId, model = defaultModel } =
      body || {};

    let validProjectId: string | null = null;
    if (projectId) {
      const check = await ensureProjectExists(projectId);
      if (check.exists) validProjectId = projectId;
    }

    const conv = await prisma.aiConversation.create({
      data: {
        title,
        mode,
        projectId: validProjectId,
        datasetId: datasetId || null,
        model,
      },
    });

    return NextResponse.json(conv, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function getConversationById(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const conv = await prisma.aiConversation.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        project: { select: { id: true, title: true } },
      },
    });
    if (!conv) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    return NextResponse.json(conv);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function updateConversationById(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (body?.action === 'clear') {
      await prisma.aiMessage.deleteMany({ where: { conversationId: id } });
      const updated = await prisma.aiConversation.update({
        where: { id },
        data: { lastResponseId: null, updatedAt: new Date() },
      });
      return NextResponse.json(updated);
    }

    const updated = await prisma.aiConversation.update({
      where: { id },
      data: {
        title: body.title ?? undefined,
        mode: body.mode ?? undefined,
        projectId: body.projectId !== undefined ? body.projectId : undefined,
        datasetId: body.datasetId !== undefined ? body.datasetId : undefined,
      },
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function deleteConversationById(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.aiConversation.delete({ where: { id } });
    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
