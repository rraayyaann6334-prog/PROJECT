import { NextRequest, NextResponse } from 'next/server';
import { getLocalStorageStats } from '@/lib/local-storage';

export async function GET(req: NextRequest) {
  try {
    const stats = await getLocalStorageStats();
    return NextResponse.json(stats);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

