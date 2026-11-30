import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDataDir, getDatabaseFilePath } from '@/lib/local-storage';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { backupName } = body;

    if (!backupName) {
      return NextResponse.json({ error: 'backupName is required' }, { status: 400 });
    }

    const dataDir = getDataDir();
    const backupFolder = path.join(dataDir, 'backups', backupName);

    if (!fs.existsSync(backupFolder)) {
      return NextResponse.json({ error: 'Backup folder not found' }, { status: 404 });
    }

    // Restore database
    const backupDb = path.join(backupFolder, 'researchmate.db');
    if (fs.existsSync(backupDb)) {
      fs.copyFileSync(backupDb, getDatabaseFilePath());
    }

    // Restore datasets
    const backupDatasets = path.join(backupFolder, 'datasets');
    let restoredFiles = 0;
    if (fs.existsSync(backupDatasets)) {
      const destDatasets = path.join(dataDir, 'datasets');
      if (!fs.existsSync(destDatasets)) {
        fs.mkdirSync(destDatasets, { recursive: true });
      }
      const files = fs.readdirSync(backupDatasets);
      for (const file of files) {
        fs.copyFileSync(path.join(backupDatasets, file), path.join(destDatasets, file));
        restoredFiles++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully restored backup "${backupName}". Database and ${restoredFiles} datasets recovered.`,
    });
  } catch (error: any) {
    console.error('Restore error:', error);
    return NextResponse.json({ error: error.message || 'Restore failed' }, { status: 500 });
  }
}

