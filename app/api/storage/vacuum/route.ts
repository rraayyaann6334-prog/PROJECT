import { NextRequest, NextResponse } from 'next/server';
import { vacuumDatabase, getLocalStorageStats } from '@/lib/local-storage';

export async function POST(req: NextRequest) {
  try {
    const res = await vacuumDatabase();
    const statsAfter = await getLocalStorageStats();
    return NextResponse.json({
      success: res.success,
      databaseSizeBytes: statsAfter.databaseSizeBytes,
      message: 'SQLite database vacuumed successfully. Unused disk space reclaimed.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

