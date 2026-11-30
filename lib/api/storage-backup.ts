import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDataDir, getDatabaseFilePath } from '@/lib/local-storage';

export async function POST(req: NextRequest) {
  try {
    const dataDir = getDataDir();
    const backupsDir = path.join(dataDir, 'backups');
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFolder = path.join(backupsDir, `backup_${timestamp}`);
    fs.mkdirSync(backupFolder, { recursive: true });

    // Copy SQLite database
    const dbSource = getDatabaseFilePath();
    let dbCopied = false;
    if (fs.existsSync(dbSource)) {
      fs.copyFileSync(dbSource, path.join(backupFolder, 'researchmate.db'));
      dbCopied = true;
    }

    // Copy datasets folder
    const datasetsSource = path.join(dataDir, 'datasets');
    let datasetsCount = 0;
    if (fs.existsSync(datasetsSource)) {
      const destDatasets = path.join(backupFolder, 'datasets');
      fs.mkdirSync(destDatasets, { recursive: true });
      const files = fs.readdirSync(datasetsSource);
      for (const file of files) {
        fs.copyFileSync(path.join(datasetsSource, file), path.join(destDatasets, file));
        datasetsCount++;
      }
    }

    // Write backup manifest
    const manifest = {
      timestamp: new Date().toISOString(),
      dbCopied,
      datasetsCount,
      path: backupFolder,
    };
    fs.writeFileSync(path.join(backupFolder, 'manifest.json'), JSON.stringify(manifest, null, 2));

    return NextResponse.json({
      success: true,
      backupName: `backup_${timestamp}`,
      backupFolder,
      datasetsCount,
      dbCopied,
    });
  } catch (error: any) {
    console.error('Backup error:', error);
    return NextResponse.json({ error: error.message || 'Backup failed' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const backupsDir = path.join(getDataDir(), 'backups');
    if (!fs.existsSync(backupsDir)) {
      return NextResponse.json({ backups: [] });
    }

    const entries = fs.readdirSync(backupsDir);
    const backups = entries
      .filter((e) => fs.statSync(path.join(backupsDir, e)).isDirectory())
      .map((name) => {
        const folder = path.join(backupsDir, name);
        const stat = fs.statSync(folder);
        let manifest: any = null;
        const manifestPath = path.join(folder, 'manifest.json');
        if (fs.existsSync(manifestPath)) {
          try {
            manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
          } catch {}
        }
        return {
          name,
          createdAt: stat.birthtime || stat.mtime,
          manifest,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ backups });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

