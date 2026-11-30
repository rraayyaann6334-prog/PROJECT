'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Bot,
  Send,
  Sparkles,
  Cpu,
  ShieldCheck,
  RefreshCw,
  BookOpen,
  FileCode,
  FlaskConical,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Database,
  Sliders,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { AIChatMessage, AIInferenceContext } from '@/lib/scientific-inference';

interface ChatMessage extends AIChatMessage {
  id: string;
  errorDetail?: string;
}

export default function AIResearchAssistantPage() {
  const params = useParams();
  const projectId = params?.id as string;

  const [project, setProject] = useState<any>(null);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check AI provider status (OpenAI, Ollama, Offline Engine)
  const refreshAiStatus = async () => {
    try {
      const res = await fetch('/api/ai/status');
      const data = await res.json();
      setAiStatus(data);
    } catch {}
  };

  useEffect(() => {
    if (!projectId) return;
    refreshAiStatus();

    fetch(`/api/projects/${projectId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setProject(data);
          const firstDs = data.datasets?.[0];
          if (firstDs) {
            setSelectedDatasetId(firstDs.id);
          }

          // Initial greeting personalized to the project
          setMessages([
            {
              id: 'init',
              role: 'assistant',
              content: `### ResearchMate Scientific AI Assistant Initialized

I am your computational research partner for **"${data.title}"** (Target Journal: *${data.targetJournal || 'Nature Portfolio'}*).

**Active Dataset Integration:**
${
  firstDs
    ? `- **Dataset:** \`${firstDs.name}\` (${firstDs.rowCount} observations × ${firstDs.columnCount} variables)
- **Quality Score:** ${firstDs.dataQualityReport ? JSON.parse(firstDs.dataQualityReport)?.qualityScore ?? 95 : 95}/100
- **Saved Statistical Tests:** ${data.analyses?.length || 0}
- **Trained ML Models:** ${data.mlModels?.length || 0}
- **Saved Figure Studio Charts:** ${data.figures?.length || 0}`
    : '- *No dataset uploaded yet. Drag & drop a CSV in Dataset Manager to start.*'
}

**Research Capabilities:**
- Formulate and test statistical hypotheses ($H_0$ vs $H_1$) using real distributions
- Evaluate machine learning performance, ROC-AUC, confusion matrices, and feature drivers
- Assess experimental protocols, sample size power requirements, and potential confounders
- Generate publication-ready LaTeX tables, mathematical equations, and structured abstracts

Select a prompt template below or inquire directly about your uploaded data.`,
              provider: 'system_initialized',
              timestamp: new Date().toLocaleTimeString(),
            },
          ]);
        }
      });
  }, [projectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeDataset = project?.datasets?.find((d: any) => d.id === selectedDatasetId) || project?.datasets?.[0];

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputPrompt;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInputPrompt('');
    setLoading(true);

    try {
      // Gather comprehensive dataset and project context
      let columnsMetadata: any[] = [];
      let qualityReport: any = {};
      try {
        columnsMetadata = JSON.parse(activeDataset?.columnsMetadata || '[]');
      } catch {}
      try {
        qualityReport = JSON.parse(activeDataset?.dataQualityReport || '{}');
      } catch {}

      // Identify target column and numerical/categorical split
      const targetColCandidate = columnsMetadata.find((c) =>
        ['diagnosis', 'target', 'class', 'responder', 'outcome', 'status', 'label'].includes(c.name.toLowerCase())
      );

      // Collect all analyses
      const analysesList = (project?.analyses || []).map((a: any) => {
        let res: any = {};
        try {
          res = JSON.parse(a.results || '{}');
        } catch {}
        return {
          id: a.id,
          title: a.title,
          testType: a.analysisType,
          statistic: res.statistic ?? res.tStatistic ?? res.fStatistic ?? res.uStatistic,
          pValue: res.pValue,
          significant: res.significant,
          apaString: a.interpretation,
          interpretation: a.interpretation,
        };
      });

      // Collect all ML models with parsed metrics, confusion matrices, and feature importances
      const mlList = (project?.mlModels || []).map((m: any) => {
        let met: any = {};
        let fi: any = [];
        try {
          met = JSON.parse(m.metrics || '{}');
        } catch {}
        try {
          fi = JSON.parse(m.featureImportance || '[]');
        } catch {}

        return {
          id: m.id,
          name: m.name,
          algorithm: m.algorithm,
          taskType: m.taskType,
          targetColumn: m.targetColumn,
          features: m.features ? JSON.parse(m.features) : [],
          metrics: met,
          featureImportance: fi,
          confusionMatrix: met.confusionMatrix,
          rocAuc: met.rocAuc ?? met.auc,
        };
      });

      // Collect saved figures
      const figureList = (project?.figures || []).map((f: any) => {
        let mappings: any = {};
        try {
          mappings = JSON.parse(f.columnMappings || '{}');
        } catch {}
        return {
          id: f.id,
          title: f.title,
          chartType: f.chartType,
          journalPreset: f.journalPreset,
          colorPalette: f.colorPalette,
          columnMappings: mappings,
        };
      });

      const inferenceContext: AIInferenceContext = {
        projectId: project?.id,
        projectName: project?.title,
        fieldOfStudy: project?.fieldOfStudy,
        targetJournal: project?.targetJournal,
        projectDescription: project?.description,
        datasetId: activeDataset?.id,
        datasetName: activeDataset?.name,
        rowCount: activeDataset?.rowCount,
        columnCount: activeDataset?.columnCount,
        fileSizeBytes: activeDataset?.fileSizeBytes,
        isCleaned: activeDataset?.isCleaned,
        qualityScore: qualityReport.qualityScore,
        missingValueRate: qualityReport.missingValueRate,
        duplicateRowsCount: qualityReport.duplicateRowsCount,
        totalOutliersDetected: qualityReport.totalOutliersDetected,
        qualityWarnings: qualityReport.warnings,
        columns: columnsMetadata.map((c) => ({
          name: c.name,
          type: c.type,
          missingCount: c.missingCount,
          uniqueCount: c.uniqueCount,
          sampleValues: c.sampleValues,
          min: c.min,
          max: c.max,
          mean: c.mean,
          median: c.median,
          std: c.std,
          outlierCount: c.outlierCount,
        })),
        targetColumn: targetColCandidate?.name,
        analyses: analysesList,
        activeAnalysis: analysesList[0],
        mlModels: mlList,
        activeMLModel: mlList[0],
        savedFigures: figureList,
      };

      // Multi-turn history
      const history = messages
        .filter((m) => m.id !== 'init')
        .slice(-8)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          context: inferenceContext,
          history,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI query failed');

      const assistantMsg: ChatMessage = {
        id: `asst_${Date.now()}`,
        role: 'assistant',
        content: data.response,
        provider: data.provider,
        errorDetail: data.errorDetail,
        timestamp: new Date().toLocaleTimeString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: `> ⚠️ **Inference Issue:** ${err.message}\n\nPlease verify that your server is running and check your configuration in Platform Settings.`,
          provider: 'system_error',
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const templates = [
    {
      title: 'Profile Dataset Variables',
      prompt: 'Profile the active dataset variables, dimensions, summary statistics, and data quality metrics.',
    },
    {
      title: 'Statistical Hypothesis Review',
      prompt: 'Formulate formal testable hypotheses ($H_0$ and $H_1$) and interpret our active statistical tests with degrees of freedom and p-values.',
    },
    {
      title: 'Machine Learning & ROC Analysis',
      prompt: 'Evaluate our trained machine learning models, explain the confusion matrix breakdown ($TP, TN, FP, FN$), and evaluate ROC-AUC discrimination.',
    },
    {
      title: 'Scientific Figure Critique',
      prompt: 'Review the saved figures from Figure Studio and recommend publication visualization enhancements for our target journal.',
    },
    {
      title: 'Draft Nature-Style Abstract',
      prompt: 'Draft a structured academic abstract in 5-sentence Nature/Lancet format (Background, Objective, Methods, Results, Significance).',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
            RESEARCH INTELLIGENCE ENGINE
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight flex items-center gap-2">
            <span>AI RESEARCH ASSISTANT</span>
          </h1>
          <p className="text-xs text-neutral-600 font-mono mt-1">
            Autonomous biostatistician & computational scientist. Dataset-aware reasoning using active project parameters.
          </p>
        </div>

        {/* Engine status indicator & Settings Shortcut */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-mono border ${
              aiStatus?.openai?.configured
                ? 'bg-[#1b3a2b] text-[#27C98A] border-[#27C98A]'
                : aiStatus?.ollama?.online
                ? 'bg-[#1b3a2b] text-[#27C98A] border-[#27C98A]'
                : 'bg-[#26261f] text-[#FFE500] border-[#555540]'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <div>
              <div className="font-bold">
                {aiStatus?.openai?.configured
                  ? `OpenAI (${aiStatus.openai.model})`
                  : aiStatus?.ollama?.online
                  ? `Ollama (${aiStatus.ollama.models?.[0] || 'Llama3'})`
                  : 'Offline Scientific Engine'}
              </div>
              <div className="text-[9px] text-neutral-400">
                {aiStatus?.openai?.configured
                  ? `Active • Key: ${aiStatus.openai.maskedKey}`
                  : aiStatus?.ollama?.online
                  ? 'Connected at localhost'
                  : 'Deterministic Local Intelligence'}
              </div>
            </div>
          </div>

          <Link
            href="/settings"
            className="p-2 bg-white border border-[#111111] hover:bg-[#FFE500] transition-colors"
            title="Configure OpenAI API Key & Model in Settings"
          >
            <Settings className="w-4 h-4 text-[#111111]" />
          </Link>

          <button
            onClick={refreshAiStatus}
            className="p-2 bg-white border border-[#111111] hover:bg-[#F7F7F2]"
            title="Refresh AI Provider Status"
          >
            <RefreshCw className="w-4 h-4 text-[#111111]" />
          </button>
        </div>
      </div>

      {/* Active Dataset Context Strip */}
      {project?.datasets && project.datasets.length > 0 && (
        <div className="bg-[#F7F7F2] border border-[#111111] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#111111]" />
            <span className="font-bold text-[#111111] uppercase tracking-wider text-[11px] font-mono">
              ACTIVE DATASET FOR INFERENCE:
            </span>
          </div>

          <div className="flex items-center gap-2">
            {project.datasets.length > 1 ? (
              <select
                value={selectedDatasetId}
                onChange={(e) => setSelectedDatasetId(e.target.value)}
                className="px-2.5 py-1 bg-white border border-[#111111] text-xs font-bold font-mono focus:outline-none"
              >
                {project.datasets.map((d: any) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rowCount} rows × {d.columnCount} cols)
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-mono font-bold text-neutral-900 bg-white px-2 py-0.5 border border-neutral-300">
                {activeDataset?.name} ({activeDataset?.rowCount} rows × {activeDataset?.columnCount} cols)
              </span>
            )}
            <span className="text-[10px] font-mono text-neutral-500">
              {project.analyses?.length || 0} tests • {project.mlModels?.length || 0} models • {project.figures?.length || 0} figures
            </span>
          </div>
        </div>
      )}

      {/* Suggested Research Prompt Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        {templates.map((tpl, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(tpl.prompt)}
            className="p-3 bg-white border border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] text-left transition-all group"
          >
            <div className="text-[10px] font-mono text-neutral-500 font-bold group-hover:text-black">
              RESEARCH PROMPT 0{i + 1}
            </div>
            <div className="text-xs font-extrabold text-[#111111] mt-0.5 leading-snug">
              {tpl.title}
            </div>
          </button>
        ))}
      </div>

      {/* Chat Conversation Scroll Area */}
      <div className="bg-white border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] min-h-[450px] max-h-[620px] overflow-y-auto space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-2 mb-1 text-[10px] font-mono text-neutral-500">
                <span className="font-bold text-black uppercase">
                  {isUser ? 'RESEARCHER' : 'RESEARCHMATE SCIENTIFIC ENGINE'}
                </span>
                <span>•</span>
                <span>{msg.timestamp}</span>
                {msg.provider && (
                  <span
                    className={`px-1.5 py-0.2 border text-[9px] font-bold ${
                      msg.provider === 'openai'
                        ? 'bg-[#1b3a2b] text-[#27C98A] border-[#27C98A]'
                        : 'bg-[#F7F7F2] text-neutral-700 border-neutral-300'
                    }`}
                  >
                    {msg.provider.toUpperCase()}
                  </span>
                )}
              </div>

              <div
                className={`p-4 max-w-3xl text-xs leading-relaxed border select-text ${
                  isUser
                    ? 'bg-[#111111] text-white border-black shadow-[2px_2px_0px_#FFE500]'
                    : 'bg-[#F7F7F2] text-[#111111] border-[#111111] shadow-[2px_2px_0px_#111111]'
                }`}
              >
                <div className="whitespace-pre-wrap font-sans space-y-2">
                  {msg.content}
                </div>

                {!isUser && (
                  <div className="pt-3 mt-3 border-t border-neutral-300 flex justify-end">
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="flex items-center gap-1 text-[10px] font-mono text-neutral-600 hover:text-black"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-[#27C98A]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === msg.id ? 'COPIED TO CLIPBOARD' : 'COPY RESPONSE'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center gap-2 text-xs font-mono text-neutral-600 animate-pulse">
            <Bot className="w-4 h-4 text-[#111111]" />
            <span>Formulating scientific synthesis and inspecting dataset parameters...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2 bg-white border-2 border-[#111111] p-2 shadow-[3px_3px_0px_#111111]"
      >
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          placeholder="Ask a scientific question, evaluate variables, request LaTeX math, or prompt statistical interpretations..."
          className="flex-1 px-3 py-2 text-xs font-mono focus:outline-none bg-transparent"
        />
        <button
          type="submit"
          disabled={loading || !inputPrompt.trim()}
          className="px-5 py-2 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-40 flex items-center gap-1.5"
        >
          <span>SEND</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
