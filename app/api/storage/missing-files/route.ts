import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/db';
import { getDataDir } from '@/lib/local-storage';

export async function GET() {
  try {
    const datasets = await prisma.dataset.findMany({
      select: { id: true, name: true, filePath: true, projectId: true },
    });

    const missingDatasets: any[] = [];
    let validDatasets = 0;

    for (const d of datasets) {
      const exists = d.filePath && fs.existsSync(d.filePath);
      if (!exists) {
        // Also check default fallback
        const fallback = path.join(getDataDir(), 'datasets', `${d.id}.json`);
        if (!fs.existsSync(fallback)) {
          missingDatasets.push({
            id: d.id,
            name: d.name,
            expectedPath: d.filePath || fallback,
            projectId: d.projectId,
          });
        } else {
          validDatasets++;
        }
      } else {
        validDatasets++;
      }
    }

    return NextResponse.json({
      totalDatasetsChecked: datasets.length,
      validDatasets,
      missingCount: missingDatasets.length,
      missingDatasets,
      healthy: missingDatasets.length === 0,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

