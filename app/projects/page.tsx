'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FolderKanban,
  Plus,
  Search,
  Database,
  BarChart3,
  Image as ImageIcon,
  BrainCircuit,
  FileText,
  Download,
  Trash2,
  Calendar,
  Layers,
  ChevronRight,
} from 'lucide-react';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedField, setSelectedField] = useState('ALL');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await fetch('/api/projects');
      const data = await res.json();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error loading projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Permanently delete project "${title}" and all its local datasets and figures?`)) return;
    try {
      setErrorMsg(null);
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Delete failed');
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      setErrorMsg(err.message || 'Delete failed');
    }
  };

  const fields = ['ALL', ...Array.from(new Set(projects.map((p) => p.fieldOfStudy)))];

  const filtered = projects.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase())) ||
      p.targetJournal.toLowerCase().includes(search.toLowerCase());

    const matchesField = selectedField === 'ALL' || p.fieldOfStudy === selectedField;
    return matchesSearch && matchesField;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#111111] pb-6">
        <div>
          <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
            LOCAL STORAGE VAULT
          </div>
          <h1 className="text-3xl font-black text-[#111111] uppercase tracking-tight">
            RESEARCH PROJECTS ({projects.length})
          </h1>
        </div>

        <Link
          href="/projects/new"
          className="flex items-center gap-1.5 px-4 py-2.5 bg-[#FFE500] text-[#111111] font-bold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>CREATE RESEARCH PROJECT</span>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white border border-[#111111] p-3 shadow-[2px_2px_0px_#111111]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search projects by title, journal, or keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none focus:border-black"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          <span className="text-[11px] font-mono text-neutral-500 mr-1">FIELD:</span>
          {fields.map((field) => (
            <button
              key={field}
              onClick={() => setSelectedField(field)}
              className={`px-2.5 py-1 text-[11px] font-mono whitespace-nowrap border transition-colors ${
                selectedField === field
                  ? 'bg-[#111111] text-white border-black font-bold'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-[#F7F7F2]'
              }`}
            >
              {field}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-[#FFF5F5] border-2 border-red-600 p-4 flex items-center justify-between text-xs font-mono font-bold text-red-700 shadow-[2px_2px_0px_#dc2626]">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="px-2 py-0.5 bg-white border border-red-300 hover:text-black">
            DISMISS
          </button>
        </div>
      )}

      {/* Projects Grid */}
      {loading ? (
        <div className="py-20 text-center font-mono text-xs text-neutral-500">
          Loading local projects from SQLite...
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((project) => (
            <div
              key={project.id}
              className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] flex flex-col justify-between hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 bg-[#FFE500] text-black font-bold text-[10px] border border-black uppercase tracking-wider">
                    {project.targetJournal}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(project.updatedAt).toLocaleDateString()}
                  </span>
                </div>

                <Link
                  href={`/projects/${project.id}`}
                  className="block font-black text-base text-[#111111] hover:underline leading-snug line-clamp-2"
                >
                  {project.title}
                </Link>

                <div className="text-[11px] font-mono text-neutral-500 mt-1">
                  {project.fieldOfStudy}
                </div>

                {project.description && (
                  <p className="text-xs text-neutral-600 mt-2 line-clamp-2 leading-relaxed">
                    {project.description}
                  </p>
                )}

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-3 gap-2 py-3 my-3 border-y border-neutral-200 text-center">
                  <div className="p-1 bg-[#F7F7F2] border border-neutral-200">
                    <div className="text-xs font-bold text-[#111111]">
                      {project._count?.datasets || 0}
                    </div>
                    <div className="text-[9px] font-mono text-neutral-500">Datasets</div>
                  </div>
                  <div className="p-1 bg-[#F7F7F2] border border-neutral-200">
                    <div className="text-xs font-bold text-[#111111]">
                      {project._count?.analyses || 0}
                    </div>
                    <div className="text-[9px] font-mono text-neutral-500">Analyses</div>
                  </div>
                  <div className="p-1 bg-[#F7F7F2] border border-neutral-200">
                    <div className="text-xs font-bold text-[#111111]">
                      {project._count?.figures || 0}
                    </div>
                    <div className="text-[9px] font-mono text-neutral-500">Figures</div>
                  </div>
                </div>
              </div>

              {/* Bottom Buttons */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1">
                  <a
                    href={`/api/projects/${project.id}/export-bundle`}
                    className="p-1.5 text-neutral-600 hover:text-black border border-neutral-300 hover:border-black bg-white"
                    title="Export local project bundle JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => handleDelete(project.id, project.title)}
                    className="p-1.5 text-neutral-600 hover:text-red-600 border border-neutral-300 hover:border-red-600 bg-white"
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <Link
                  href={`/projects/${project.id}`}
                  className="flex items-center gap-1 px-3 py-1.5 bg-[#111111] text-white text-xs font-bold border border-black hover:bg-[#FFE500] hover:text-black transition-colors"
                >
                  <span>WORKSPACE</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#111111] p-12 text-center space-y-3">
          <FolderKanban className="w-10 h-10 mx-auto text-neutral-400" />
          <h3 className="font-bold text-sm text-[#111111]">No matching projects found</h3>
          <p className="text-xs font-mono text-neutral-500">
            Create a new research project or clear your search filters.
          </p>
          <Link
            href="/projects/new"
            className="inline-block px-4 py-2 bg-[#FFE500] text-black font-bold text-xs border border-black shadow-[2px_2px_0px_#111111]"
          >
            CREATE PROJECT
          </Link>
        </div>
      )}
    </div>
  );
}

