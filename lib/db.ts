import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Ensures Vercel's ephemeral /tmp SQLite database exists when running in a
 * read-only serverless filesystem without a remote DATABASE_URL.
 */
function resolveServerlessSqliteUrl(): string | undefined {
  if (process.env.VERCEL !== '1') {
    return undefined;
  }

  const envUrl = process.env.DATABASE_URL || '';
  if (envUrl && !envUrl.startsWith('file:..') && !envUrl.startsWith('file:./')) {
    return envUrl;
  }

  const tmpDbPath = '/tmp/researchmate.db';
  try {
    if (!fs.existsSync(tmpDbPath)) {
      const templatePath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'prisma', 'template.db');
      if (fs.existsSync(templatePath)) {
        fs.copyFileSync(templatePath, tmpDbPath);
      }
    }
  } catch (err) {
    console.warn('Unable to initialize /tmp/researchmate.db:', err);
  }

  return `file:${tmpDbPath}`;
}

const serverlessDbUrl = resolveServerlessSqliteUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(serverlessDbUrl ? { datasources: { db: { url: serverlessDbUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/**
 * Ensures the referenced project exists before inserting child records.
 * On Vercel ephemeral /tmp SQLite, auto-recovers the project row if missing
 * (e.g. after a serverless cold start) to prevent foreign key failures.
 */
export async function ensureProjectExists(
  projectId: string,
  fallbackTitle?: string
): Promise<{ exists: boolean; recovered?: boolean }> {
  if (!projectId) return { exists: false };

  const existing = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (existing) {
    return { exists: true };
  }

  if (process.env.VERCEL === '1') {
    await prisma.project.upsert({
      where: { id: projectId },
      update: {},
      create: {
        id: projectId,
        title: fallbackTitle || 'Research Project',
        description: '',
        fieldOfStudy: 'General Science',
        targetJournal: 'Nature',
        tags: '[]',
      },
    });
    return { exists: true, recovered: true };
  }

  return { exists: false };
}

export default prisma;

