'use client';

import React, { useEffect, useState } from 'react';
import {
  HardDrive,
  Database,
  Trash2,
  RefreshCw,
  FolderOpen,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Server,
  FileText,
} from 'lucide-react';

export default function StorageManagementPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [vacuuming, setVacuuming] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [backups, setBackups] = useState<any[]>([]);
  const [missingReport, setMissingReport] = useState<any>(null);
  const [message, setMessage] = useState('');

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/storage/stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBackups = async () => {
    try {
      const res = await fetch('/api/storage/backup');
      const data = await res.json();
      if (data.backups) setBackups(data.backups);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchBackups();
  }, []);

  const handleBackup = async () => {
    setBackingUp(true);
    setMessage('');
    try {
      const res = await fetch('/api/storage/backup', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setMessage(`Full backup created successfully: ${data.backupName}`);
        await fetchBackups();
      } else {
        setMessage(`Backup failed: ${data.error}`);
      }
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestore = async (backupName: string) => {
    if (!confirm(`Restore from "${backupName}"? Current database and files will be recovered from this snapshot.`)) return;
    setRestoring(true);
    setMessage('');
    try {
      const res = await fetch('/api/storage/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupName }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(data.message);
        await fetchStats();
      } else {
        setMessage(`Restore failed: ${data.error}`);
      }
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setRestoring(false);
    }
  };

  const handleScanMissingFiles = async () => {
    setScanning(true);
    try {
      const res = await fetch('/api/storage/missing-files');
      const data = await res.json();
      setMissingReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setScanning(false);
    }
  };

  const handleVacuum = async () => {
    setVacuuming(true);
    setMessage('');
    try {
      const res = await fetch('/api/storage/vacuum', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setMessage('SQLite database successfully defragmented via VACUUM.');
        await fetchStats();
      }
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setVacuuming(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
            HOST SYSTEM FOOTPRINT
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight flex items-center gap-2">
            <HardDrive className="w-7 h-7 text-[#111111]" />
            <span>LOCAL STORAGE MANAGEMENT</span>
          </h1>
          <p className="text-xs text-neutral-600 font-mono mt-1">
            Transparent breakdown of disk space utilized by SQLite and local data directories.
          </p>
        </div>

        <button
          onClick={fetchStats}
          className="p-2 bg-white border border-[#111111] shadow-[2px_2px_0px_#111111] self-start sm:self-auto"
          title="Refresh storage statistics"
        >
          <RefreshCw className={`w-4 h-4 text-[#111111] ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Primary Storage Footprint Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase">
            TOTAL DISK FOOTPRINT
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {formatBytes(stats?.totalSizeBytes)}
          </div>
          <div className="text-[10px] font-mono text-[#27C98A] font-bold mt-1">
            Zero cloud storage
          </div>
        </div>

        <div className="bg-white border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase">
            SQLITE DATABASE FILE
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {formatBytes(stats?.databaseSizeBytes)}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1">
            researchmate.db
          </div>
        </div>

        <div className="bg-white border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase">
            RAW DATASETS (CSV/XLSX)
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {formatBytes(stats?.datasetsSizeBytes)}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1">
            {stats?.counts.datasets || 0} local files
          </div>
        </div>

        <div className="bg-white border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase">
            FIGURES & REPORTS
          </div>
          <div className="text-2xl font-black text-[#111111] mt-2">
            {formatBytes((stats?.figuresSizeBytes || 0) + (stats?.reportsSizeBytes || 0))}
          </div>
          <div className="text-[10px] font-mono text-neutral-500 mt-1">
            Lossless vector caches
          </div>
        </div>
      </div>

      {/* Local Filesystem Paths & Architecture */}
      <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
        <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider pb-2 border-b border-neutral-200 flex items-center justify-between">
          <span>HOST PC FILESYSTEM PATHS</span>
          <span className="text-[10px] text-[#27C98A] font-bold">100% EMBEDDED</span>
        </div>

        <div className="space-y-3 font-mono text-xs">
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <span className="text-neutral-500 text-[10px] block">DATABASE FILE:</span>
            <span className="font-bold text-black break-all">
              {stats?.paths.databaseFile || './data/researchmate.db'}
            </span>
          </div>

          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <span className="text-neutral-500 text-[10px] block">DATASET RAW STORAGE DIRECTORY:</span>
            <span className="font-bold text-black break-all">
              {stats?.paths.datasetsDir || './data/datasets'}
            </span>
          </div>
        </div>
      </div>

      {/* Database Entity Row Breakdown */}
      <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
        <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider pb-2 border-b border-neutral-200">
          SQLITE TABLE RECORD COUNTS
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-center font-mono">
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <div className="text-xl font-black text-black">{stats?.counts.projects || 0}</div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Projects</div>
          </div>
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <div className="text-xl font-black text-black">{stats?.counts.datasets || 0}</div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Datasets</div>
          </div>
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <div className="text-xl font-black text-black">{stats?.counts.analyses || 0}</div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Analyses</div>
          </div>
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <div className="text-xl font-black text-black">{stats?.counts.figures || 0}</div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Figures</div>
          </div>
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <div className="text-xl font-black text-black">{stats?.counts.mlModels || 0}</div>
            <div className="text-[10px] text-neutral-500 mt-0.5">ML Models</div>
          </div>
          <div className="p-3 bg-[#F7F7F2] border border-neutral-300">
            <div className="text-xl font-black text-black">{stats?.counts.reports || 0}</div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Reports</div>
          </div>
        </div>
      </div>

      {/* Backup & Restoration Section */}
      <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
          <div>
            <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider">
              DATABASE BACKUPS & SNAPSHOTS
            </div>
            <p className="text-xs text-neutral-500 font-mono mt-0.5">
              Create offline snapshots of SQLite records and raw dataset files to ./data/backups.
            </p>
          </div>
          <button
            onClick={handleBackup}
            disabled={backingUp}
            className="px-4 py-2 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
          >
            {backingUp ? 'CREATING BACKUP...' : 'CREATE NEW BACKUP SNAPSHOT'}
          </button>
        </div>

        {backups.length > 0 ? (
          <div className="divide-y divide-neutral-200 font-mono text-xs">
            {backups.map((b) => (
              <div key={b.name} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-black">{b.name}</div>
                  <div className="text-[10px] text-neutral-500">
                    Created: {new Date(b.createdAt).toLocaleString()} • Datasets:{' '}
                    {b.manifest?.datasetsCount ?? 'N/A'}
                  </div>
                </div>
                <button
                  onClick={() => handleRestore(b.name)}
                  disabled={restoring}
                  className="px-3 py-1 bg-white border border-[#111111] text-xs font-bold hover:bg-[#FFE500] disabled:opacity-50"
                >
                  {restoring ? 'RESTORING...' : 'RESTORE'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs font-mono text-neutral-400 py-3 text-center">
            No previous backups found. Click above to create your first snapshot.
          </div>
        )}
      </div>

      {/* Missing-File Diagnostic Scan */}
      <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
          <div>
            <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider">
              DATASET INTEGRITY & MISSING-FILE DETECTOR
            </div>
            <p className="text-xs text-neutral-500 font-mono mt-0.5">
              Verify that every SQLite dataset reference points to a valid file on disk.
            </p>
          </div>
          <button
            onClick={handleScanMissingFiles}
            disabled={scanning}
            className="px-4 py-2 bg-[#F7F7F2] text-black font-bold text-xs border border-black hover:bg-neutral-200 font-mono disabled:opacity-50"
          >
            {scanning ? 'SCANNING FILESYSTEM...' : 'SCAN INTEGRITY'}
          </button>
        </div>

        {missingReport && (
          <div className={`p-3 border font-mono text-xs ${missingReport.healthy ? 'bg-green-50 border-green-300 text-green-900' : 'bg-red-50 border-red-300 text-red-900'}`}>
            <div className="font-bold">
              {missingReport.healthy ? '✓ All dataset files verified intact on local filesystem.' : `⚠️ Warning: ${missingReport.missingCount} dataset file(s) missing from disk!`}
            </div>
            <div className="text-[10px] text-neutral-600 mt-1">
              Checked {missingReport.totalDatasetsChecked} database records • {missingReport.validDatasets} confirmed on disk.
            </div>
          </div>
        )}
      </div>

      {/* Database Maintenance Tools */}
      <div className="bg-[#111111] text-white border-2 border-black p-5 shadow-[4px_4px_0px_#FFE500] space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-700">
          <span className="text-xs font-mono font-bold text-[#FFE500] uppercase tracking-wider">
            SQLITE ENGINE OPTIMIZATION
          </span>
          <span className="text-[10px] font-mono text-[#27C98A]">OFFLINE SAFE</span>
        </div>

        <p className="text-xs text-neutral-300 font-mono leading-relaxed">
          The <code className="text-[#FFE500]">VACUUM</code> operation cleans up fragmentation, reorganizes internal B-trees, and reclaims disk space left behind by deleted datasets or analyses.
        </p>

        {message && (
          <div className="p-3 bg-[#1e1e1e] border border-[#27C98A] text-xs font-mono text-[#27C98A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <div className="pt-2">
          <button
            onClick={handleVacuum}
            disabled={vacuuming}
            className="px-5 py-2.5 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#FFFFFF] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
          >
            {vacuuming ? 'VACUUMING DATABASE...' : 'EXECUTE SQLITE VACUUM'}
          </button>
        </div>
      </div>
    </div>
  );
}

