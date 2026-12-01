import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { z } from 'zod';
import { normalizeAuthorList, validateAuthors } from '@/lib/author-utils';

const authorSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().optional().default(''),
  department: z.string().optional().default(''),
  institution: z.string().optional().default(''),
  academicDegree: z.string().optional().default(''),
  designation: z.string().optional().default(''),
  email: z.string().optional().default(''),
  affiliation: z.string().optional().default(''),
  country: z.string().optional().default(''),
  isCorresponding: z.boolean().optional().default(false),
  sortOrder: z.number().optional(),
});

const createProjectSchema = z.object({
  title: z.string().min(1, 'Project title is required'),
  description: z.string().optional(),
  fieldOfStudy: z.string().default('General Science'),
  targetJournal: z.string().default('Nature'),
  tags: z.array(z.string()).default([]),
  showAuthorEmail: z.boolean().default(true),
  authors: z.array(authorSchema).optional().default([]),
});

export async function GET(req: NextRequest) {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        authors: {
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: {
            datasets: true,
            analyses: true,
            figures: true,
            mlModels: true,
            reports: true,
          },
        },
      },
    });

    return NextResponse.json(projects);
  } catch (error: any) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch projects' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = createProjectSchema.parse(body);

    const normalizedAuthors = normalizeAuthorList(validated.authors);
    if (normalizedAuthors.length > 0) {
      const authValidation = validateAuthors(normalizedAuthors);
      if (!authValidation.valid) {
        const firstFieldErr = Object.values(authValidation.fieldErrors)
          .flatMap((fe) => Object.values(fe))
          .find(Boolean);
        const msg = firstFieldErr || authValidation.globalErrors[0] || 'Invalid author information';
        return NextResponse.json({ error: msg, validation: authValidation }, { status: 400 });
      }
    }

    const project = await prisma.project.create({
      data: {
        title: validated.title,
        description: validated.description || '',
        fieldOfStudy: validated.fieldOfStudy,
        targetJournal: validated.targetJournal,
        tags: JSON.stringify(validated.tags),
        showAuthorEmail: validated.showAuthorEmail,
        authors: {
          create: normalizedAuthors.map((a, idx) => ({
            fullName: a.fullName,
            department: a.department,
            institution: a.institution || '',
            academicDegree: a.academicDegree || '',
            designation: a.designation || '',
            email: a.email || '',
            affiliation: a.affiliation || '',
            country: a.country || '',
            isCorresponding: Boolean(a.isCorresponding),
            sortOrder: idx,
          })),
        },
      },
      include: {
        authors: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        projectId: project.id,
        action: 'PROJECT_CREATED',
        entityType: 'Project',
        entityId: project.id,
        details: JSON.stringify({ title: project.title, authorCount: normalizedAuthors.length }),
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error: any) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: error.errors ? error.errors[0].message : error.message || 'Invalid request' },
      { status: 400 }
    );
  }
}

