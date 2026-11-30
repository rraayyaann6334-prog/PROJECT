'use client';

import React, { useEffect, useState } from 'react';
import {
  Settings,
  Cpu,
  ShieldCheck,
  Lock,
  Save,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Palette,
  HardDrive,
} from 'lucide-react';
import { JOURNAL_PRESETS, COLOR_PALETTES } from '@/lib/journal-presets';

export default function SettingsPage() {
  const [ollamaEndpoint, setOllamaEndpoint] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [journalPreset, setJournalPreset] = useState('nature');
  const [defaultDpi, setDefaultDpi] = useState(300);
  const [localPinProtected, setLocalPinProtected] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini');
  const [openaiConfigured, setOpenaiConfigured] = useState(false);
  const [openaiMaskedKey, setOpenaiMaskedKey] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<{
    online: boolean;
    error?: string;
  }>({ online: false });
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const [settingsRes, aiRes] = await Promise.all([
        fetch('/api/settings').then((r) => r.json()),
        fetch('/api/ai/status').then((r) => r.json()),
      ]);

      if (!settingsRes.error) {
        setOllamaEndpoint(settingsRes.ollamaEndpoint || 'http://localhost:11434');
        setOllamaModel(settingsRes.ollamaModel || 'llama3');
        setJournalPreset(settingsRes.journalPreset || 'nature');
        setDefaultDpi(settingsRes.defaultDpi || 300);
        setLocalPinProtected(!!settingsRes.localPinProtected);
        if (settingsRes.openai) {
          setOpenaiConfigured(!!settingsRes.openai.configured);
          setOpenaiMaskedKey(settingsRes.openai.maskedKey || null);
          setOpenaiModel(settingsRes.openai.model || 'gpt-4o-mini');
        }
      }

      setOllamaStatus({
        online: !!aiRes.ollama?.online,
        error: aiRes.ollama?.error,
      });
      if (Array.isArray(aiRes.ollama?.models)) {
        setAvailableModels(aiRes.ollama.models);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleTestOllama = async () => {
    setPinging(true);
    try {
      const res = await fetch('/api/ai/status');
      const data = await res.json();
      setOllamaStatus({
        online: !!data.online,
        error: data.online ? undefined : 'Connection refused at endpoint',
      });
      if (Array.isArray(data.models)) {
        setAvailableModels(data.models);
      }
    } catch (err: any) {
      setOllamaStatus({ online: false, error: err.message });
    } finally {
      setPinging(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ollamaEndpoint,
          ollamaModel,
          journalPreset,
          defaultDpi: Number(defaultDpi),
          localPinProtected,
          pinCode: pinCode || undefined,
          openaiApiKey: openaiApiKey.trim() ? openaiApiKey.trim() : undefined,
          openaiModel,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings');
      if (data.openai) {
        setOpenaiConfigured(!!data.openai.configured);
        setOpenaiMaskedKey(data.openai.maskedKey || null);
        setOpenaiApiKey('');
      }
      setSuccessMsg('Settings and API configuration saved locally.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving settings');
      setTimeout(() => setErrorMsg(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-xs font-mono">Loading local configuration...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
            LOCAL RUNTIME CONFIGURATION
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-7 h-7 text-[#111111]" />
            <span>PLATFORM SETTINGS</span>
          </h1>
          <p className="text-xs text-neutral-600 font-mono mt-1">
            Configure local AI inference providers, default journal standards, and offline security.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* OpenAI API Configuration */}
        <div className="bg-white border-2 border-[#111111] p-6 shadow-[3px_3px_0px_#111111] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-[#111111]" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#111111]">
                OFFICIAL OPENAI API INTEGRATION
              </h3>
            </div>
            <div
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border uppercase ${
                openaiConfigured
                  ? 'bg-[#1b3a2b] text-[#27C98A] border-[#27C98A]'
                  : 'bg-[#26261f] text-[#FFE500] border-[#555540]'
              }`}
            >
              {openaiConfigured ? `KEY ACTIVE (${openaiMaskedKey || 'CONFIGURED'})` : 'NO KEY SET (USING OFFLINE ENGINE)'}
            </div>
          </div>

          <p className="text-xs text-neutral-600 leading-relaxed font-mono">
            Powers the AI Research Assistant with OpenAI language models. Keys are stored exclusively on this machine in <code className="bg-neutral-100 px-1 border border-neutral-300">.env</code> and are never exposed to client-side browsers.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                OPENAI API KEY:
              </label>
              <input
                type="password"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                placeholder={openaiConfigured ? `Current: ${openaiMaskedKey} (Enter new key to update)` : 'sk-... or key_...'}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              />
              <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                {openaiConfigured ? `✓ API key currently loaded into backend environment.` : 'Leave blank to use the local deterministic scientific engine.'}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                MODEL SELECTION:
              </label>
              <select
                value={openaiModel}
                onChange={(e) => setOpenaiModel(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              >
                <option value="gpt-4o-mini">gpt-4o-mini (Recommended • Fast & High Accuracy)</option>
                <option value="gpt-4o">gpt-4o (Omni • Highest Reasoning Capability)</option>
                <option value="gpt-4-turbo">gpt-4-turbo (High Context)</option>
                <option value="o1-mini">o1-mini (Specialized Reasoning)</option>
              </select>
            </div>
          </div>
        </div>
        {/* AI & Ollama Configuration */}
        <div className="bg-white border-2 border-[#111111] p-6 shadow-[3px_3px_0px_#111111] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-[#111111]" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#111111]">
                LOCAL AI & OLLAMA CONFIGURATION
              </h3>
            </div>
            <div
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border uppercase ${
                ollamaStatus.online
                  ? 'bg-[#1b3a2b] text-[#27C98A] border-[#27C98A]'
                  : 'bg-[#26261f] text-[#FFE500] border-[#555540]'
              }`}
            >
              {ollamaStatus.online ? 'OLLAMA ONLINE' : 'OFFLINE HEURISTICS ACTIVE'}
            </div>
          </div>

          <p className="text-xs text-neutral-600 leading-relaxed">
            ResearchMate employs a provider-independent AI architecture. If local Ollama is active on your machine, you can select any installed model. If Ollama is offline, the built-in deterministic scientific reasoning engine functions seamlessly without requiring internet access.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                OLLAMA HTTP ENDPOINT:
              </label>
              <input
                type="text"
                value={ollamaEndpoint}
                onChange={(e) => setOllamaEndpoint(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                DEFAULT MODEL IDENTIFIER:
              </label>
              {availableModels.length > 0 ? (
                <select
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
                >
                  {availableModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  placeholder="e.g. llama3, mistral, deepseek-r1"
                  className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
                />
              )}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={handleTestOllama}
              disabled={pinging}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#111111] text-xs font-bold border border-black shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${pinging ? 'animate-spin' : ''}`} />
              <span>TEST LOCAL CONNECTION</span>
            </button>
            <span className="text-[11px] font-mono text-neutral-500">
              {ollamaStatus.online
                ? `Found ${availableModels.length} models on localhost.`
                : 'Ollama not detected; Heuristic Engine ready.'}
            </span>
          </div>
        </div>

        {/* Publication Figure & DPI Defaults */}
        <div className="bg-white border-2 border-[#111111] p-6 shadow-[3px_3px_0px_#111111] space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-200">
            <Palette className="w-5 h-5 text-[#111111]" />
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#111111]">
              JOURNAL STANDARDS & RASTER DPI DEFAULTS
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                DEFAULT JOURNAL COMPLIANCE RULE:
              </label>
              <select
                value={journalPreset}
                onChange={(e) => setJournalPreset(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
              >
                {Object.values(JOURNAL_PRESETS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.singleColWidthMm} mm single column)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                DEFAULT RASTER EXPORT RESOLUTION:
              </label>
              <div className="flex gap-3 pt-1">
                {[300, 600].map((dpi) => (
                  <label
                    key={dpi}
                    className={`flex-1 p-2 border text-center font-mono text-xs cursor-pointer ${
                      defaultDpi === dpi
                        ? 'bg-[#111111] text-white font-bold border-black'
                        : 'bg-[#F7F7F2] text-neutral-800 border-neutral-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="dpi"
                      checked={defaultDpi === dpi}
                      onChange={() => setDefaultDpi(dpi)}
                      className="hidden"
                    />
                    <span>{dpi} DPI ({dpi === 300 ? 'Standard Print' : 'Ultra High Res'})</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Local Security & Privacy */}
        <div className="bg-white border-2 border-[#111111] p-6 shadow-[3px_3px_0px_#111111] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#111111]" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#111111]">
                OFFLINE ACCESS & LOCAL PIN PROTECTION
              </h3>
            </div>
            <span className="text-[10px] font-mono text-[#27C98A] font-bold">
              NO EXTERNAL AUTH PROVIDER
            </span>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={localPinProtected}
              onChange={(e) => setLocalPinProtected(e.target.checked)}
              className="w-4 h-4"
            />
            <div>
              <div className="text-xs font-bold text-[#111111]">
                Require Local PIN / Password on Startup
              </div>
              <div className="text-[11px] text-neutral-500 font-mono mt-0.5">
                Restricts workspace viewing on shared laboratory workstations.
              </div>
            </div>
          </label>

          {localPinProtected && (
            <div className="pt-2 max-w-xs">
              <label className="block text-[10px] font-mono text-neutral-600 mb-1">
                SET NEW ACCESS PIN:
              </label>
              <input
                type="password"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Enter 4-6 digit numeric PIN"
                className="w-full px-3 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between pt-2">
          {successMsg ? (
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#27C98A]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          ) : errorMsg ? (
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-red-600">
              <AlertTriangle className="w-4 h-4" />
              <span>{errorMsg}</span>
            </div>
          ) : (
            <div />
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#FFE500] text-black font-extrabold text-xs border-2 border-black shadow-[3px_3px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'SAVING...' : 'SAVE CONFIGURATION'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

