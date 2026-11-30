import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { readDatasetFile } from '@/lib/local-storage';
import Papa from 'papaparse';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') || 'csv';

    const dataset = await prisma.dataset.findUnique({
      where: { id },
    });

    if (!dataset) {
      return NextResponse.json({ error: 'Dataset not found' }, { status: 404 });
    }

    const rows = readDatasetFile(id, 10000, 300000);

    if (format === 'json') {
      let jsonStr = '[]';
      try {
        jsonStr = JSON.stringify(rows, null, 2);
      } catch {
        jsonStr = JSON.stringify(rows.slice(0, 500), null, 2);
      }
      return new NextResponse(jsonStr, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${dataset.name.replace(/[^a-zA-Z0-9]/g, '_')}.json"`,
        },
      });
    }

    // Default: CSV export
    let csv = '';
    try {
      csv = Papa.unparse(rows);
    } catch {
      csv = Papa.unparse(rows.slice(0, 1000));
    }
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${dataset.name.replace(/[^a-zA-Z0-9]/g, '_')}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

