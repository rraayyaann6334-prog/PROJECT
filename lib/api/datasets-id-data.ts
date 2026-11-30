import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { readDatasetFile, readDatasetRowsAsync } from '@/lib/local-storage';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const search = searchParams.get('search')?.toLowerCase() || '';
    const sortBy = searchParams.get('sortBy');
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const all = searchParams.get('all') === 'true';

    // Retrieve dataset metadata for accurate row count
    const datasetMeta = await prisma.dataset.findUnique({
      where: { id },
      select: { rowCount: true },
    });
    const totalDbRows = datasetMeta?.rowCount || 0;

    if (all) {
      // Return safe capped rows for plotting/modeling (up to 5,000 rows)
      const rows = readDatasetFile(id, 5000);
      return NextResponse.json({
        rows,
        totalRows: totalDbRows || rows.length,
      });
    }

    // Fast streaming pagination when no custom sorting is applied
    if (!sortBy) {
      const startIndex = (page - 1) * limit;
      const { rows } = await readDatasetRowsAsync(id, {
        offset: startIndex,
        limit,
        search,
      });

      const effectiveTotal = search ? rows.length : (totalDbRows || rows.length);

      return NextResponse.json({
        rows,
        page,
        limit,
        totalRows: effectiveTotal,
        totalPages: Math.ceil(effectiveTotal / limit) || 1,
      });
    }

    // When sorting is requested, read up to 10,000 records safely
    const allRows = readDatasetFile(id, 10000);
    let filtered = allRows;
    if (search) {
      filtered = filtered.filter((row) =>
        Object.values(row).some((val) =>
          val !== null && val !== undefined && String(val).toLowerCase().includes(search)
        )
      );
    }

    filtered.sort((a, b) => {
      const valA = a[sortBy];
      const valB = b[sortBy];
      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
      return sortOrder === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });

    const startIndex = (page - 1) * limit;
    const paginatedRows = filtered.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      rows: paginatedRows,
      page,
      limit,
      totalRows: totalDbRows || filtered.length,
      totalPages: Math.ceil((totalDbRows || filtered.length) / limit) || 1,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

