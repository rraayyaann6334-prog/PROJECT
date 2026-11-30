'use client';

import React, { useState } from 'react';
import { Play, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

interface LivePredictionBenchProps {
  modelId: string;
  modelName: string;
  algorithm: string;
  taskType: string;
  features: string[];
}

export default function LivePredictionBench({
  modelId,
  modelName,
  algorithm,
  taskType,
  features,
}: LivePredictionBenchProps) {
  const [inputs, setInputs] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    features.forEach((f) => (init[f] = 10.0));
    return init;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    prediction: any;
    confidence?: number;
    explanation?: string;
  } | null>(null);

  const handleInputChange = (feat: string, val: string) => {
    setInputs((prev) => ({
      ...prev,
      [feat]: parseFloat(val) || 0,
    }));
  };

  const handleRunPredict = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/ml/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId, inputValues: inputs }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
      } else {
        setError(data.error || 'Prediction failed');
      }
    } catch (err: any) {
      setError(err.message || 'Inference error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111]">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#111111]">
        <div>
          <h3 className="font-extrabold text-sm text-[#111111] uppercase tracking-wider flex items-center gap-2">
            <Play className="w-4 h-4 text-[#27C98A]" />
            <span>Interactive Live Inference Bench</span>
          </h3>
          <p className="text-[11px] text-neutral-600 font-mono mt-0.5">
            Model: {modelName} ({algorithm.toUpperCase()})
          </p>
        </div>
        <button
          onClick={handleRunPredict}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFE500] text-[#111111] font-bold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50"
        >
          {loading ? 'Evaluating...' : 'RUN PREDICTION'}
        </button>
      </div>

      {error && (
        <div className="mb-3 px-3 py-2 bg-[#FFF5F5] border border-red-500 text-xs font-mono font-bold text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-[10px] text-red-500 hover:text-black">
            DISMISS
          </button>
        </div>
      )}

      {/* Feature input grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-4">
        {features.map((feat) => (
          <div key={feat} className="p-2 bg-[#F7F7F2] border border-neutral-300">
            <label className="block text-[10px] font-mono font-bold text-[#111111] uppercase truncate mb-1">
              {feat}
            </label>
            <input
              type="number"
              step="any"
              value={inputs[feat] ?? ''}
              onChange={(e) => handleInputChange(feat, e.target.value)}
              className="w-full px-2 py-1 bg-white border border-[#111111] text-xs font-mono font-bold text-[#111111] focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        ))}
      </div>

      {/* Prediction Output */}
      {result && (
        <div className="p-3 bg-[#111111] text-white border border-black shadow-[2px_2px_0px_#FFE500] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div>
            <div className="text-[10px] font-mono tracking-widest text-[#FFE500] uppercase">
              PREDICTED OUTCOME ({taskType.toUpperCase()})
            </div>
            <div className="text-xl font-black text-white mt-0.5 flex items-center gap-2">
              <span>{String(result.prediction)}</span>
              {result.confidence !== undefined && (
                <span className="text-xs px-2 py-0.5 bg-[#27C98A] text-black font-mono font-bold">
                  {(result.confidence * 100).toFixed(1)}% CONFIDENCE
                </span>
              )}
            </div>
            {result.explanation && (
              <p className="text-[11px] text-neutral-300 font-mono mt-1">
                {result.explanation}
              </p>
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono text-[#27C98A] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified Local Inference</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

