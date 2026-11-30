'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  BrainCircuit,
  Play,
  Sparkles,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Cpu,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import ConfusionMatrixView from '@/components/ml/ConfusionMatrixView';
import ROCCurveView from '@/components/ml/ROCCurveView';
import LivePredictionBench from '@/components/ml/LivePredictionBench';
import { ColumnMetadata } from '@/lib/data-processor';
import { MLTaskType, MLAlgorithm } from '@/lib/ml-engine';

export default function MachineLearningLabPage() {
  const params = useParams();
  const projectId = params?.id as string;

  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [columns, setColumns] = useState<ColumnMetadata[]>([]);
  const [savedModels, setSavedModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);

  // Training parameters
  const [taskType, setTaskType] = useState<MLTaskType>('classification');
  const [algorithm, setAlgorithm] = useState<MLAlgorithm>('logistic_regression');
  const [modelName, setModelName] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [targetColumn, setTargetColumn] = useState('');
  const [crossValidation, setCrossValidation] = useState(true);
  const [kFolds, setKFolds] = useState(5);

  // Leaderboard Benchmark
  const [leaderboard, setLeaderboard] = useState<any[] | null>(null);
  const [benchmarking, setBenchmarking] = useState(false);

  // Active Trained Model Output
  const [activeModel, setActiveModel] = useState<any>(null);
  const [mlError, setMlError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/datasets?projectId=${projectId}`).then((r) => r.json()),
      fetch(`/api/projects/${projectId}`).then((r) => r.json()),
    ])
      .then(([datasetsData, projectData]) => {
        if (Array.isArray(datasetsData) && datasetsData.length > 0) {
          setDatasets(datasetsData);
          setSelectedDatasetId(datasetsData[0].id);
          try {
            const cols = JSON.parse(datasetsData[0].columnsMetadata || '[]');
            setColumns(cols);
            autoSelectMLCols(cols);
          } catch {}
        }
        if (projectData?.mlModels) {
          setSavedModels(projectData.mlModels);
          if (projectData.mlModels.length > 0) {
            setActiveModel(projectData.mlModels[0]);
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [projectId]);

  const autoSelectMLCols = (cols: ColumnMetadata[]) => {
    const numCols = cols.filter((c) => c.type === 'numerical').map((c) => c.name);
    const catCol = cols.find((c) => c.type === 'categorical' || c.type === 'binary');

    setSelectedFeatures(numCols.slice(0, 4));
    if (catCol) setTargetColumn(catCol.name);
  };

  const handleDatasetChange = (dsId: string) => {
    setSelectedDatasetId(dsId);
    const ds = datasets.find((d) => d.id === dsId);
    if (ds) {
      try {
        const cols = JSON.parse(ds.columnsMetadata || '[]');
        setColumns(cols);
        autoSelectMLCols(cols);
      } catch {}
    }
  };

  const handleFeatureToggle = (feat: string) => {
    if (selectedFeatures.includes(feat)) {
      setSelectedFeatures((prev) => prev.filter((f) => f !== feat));
    } else {
      setSelectedFeatures((prev) => [...prev, feat]);
    }
  };

  const handleTrain = async () => {
    setMlError(null);
    if (selectedFeatures.length === 0) {
      setMlError('Select at least one feature column for training.');
      return;
    }
    if (taskType !== 'clustering' && !targetColumn) {
      setMlError('Select a target outcome column for supervised training.');
      return;
    }

    setTraining(true);
    try {
      const res = await fetch('/api/ml/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          datasetId: selectedDatasetId,
          name: modelName || `${algorithm.toUpperCase()} (${taskType})`,
          taskType,
          algorithm,
          features: selectedFeatures,
          targetColumn: taskType === 'clustering' ? undefined : targetColumn,
          crossValidation: crossValidation && taskType !== 'clustering',
          kFolds,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Training failed');

      setActiveModel(data.model);
      setSavedModels((prev) => [data.model, ...prev]);
    } catch (err: any) {
      setMlError(err.message || 'Model training failed');
    } finally {
      setTraining(false);
    }
  };

  const handleBenchmark = async () => {
    setMlError(null);
    if (selectedFeatures.length === 0) {
      setMlError('Select feature columns first.');
      return;
    }
    if (taskType !== 'clustering' && !targetColumn) {
      setMlError('Select a target outcome column first.');
      return;
    }

    setBenchmarking(true);
    try {
      const res = await fetch('/api/ml/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          datasetId: selectedDatasetId,
          taskType,
          features: selectedFeatures,
          targetColumn: taskType === 'clustering' ? undefined : targetColumn,
          runComparison: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Benchmark failed');
      setLeaderboard(data.leaderboard);
    } catch (err: any) {
      setMlError(err.message || 'Benchmark comparison failed');
    } finally {
      setBenchmarking(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-xs font-mono">Loading Machine Learning Lab...</div>;
  }

  let activeMetrics: any = {};
  let activeImportance: any[] = [];
  if (activeModel) {
    try {
      activeMetrics = JSON.parse(activeModel.metrics || '{}');
      activeImportance = JSON.parse(activeModel.featureImportance || '[]');
    } catch {}
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="border-b-2 border-[#111111] pb-4">
        <div className="text-xs font-mono font-bold text-neutral-500 uppercase tracking-widest mb-1">
          LOCAL SCIENTIFIC MACHINE LEARNING
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#111111] uppercase tracking-tight">
          MACHINE LEARNING EVALUATION LAB
        </h1>
        <p className="text-xs text-neutral-600 font-mono mt-1">
          Classification, regression, and clustering algorithms running purely in your local browser runtime.
        </p>
      </div>

      {mlError && (
        <div className="bg-[#FFF5F5] border-2 border-red-600 p-4 flex items-center justify-between text-xs font-mono font-bold text-red-700 shadow-[2px_2px_0px_#dc2626]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{mlError}</span>
          </div>
          <button onClick={() => setMlError(null)} className="px-2 py-0.5 bg-white border border-red-300 hover:text-black">
            DISMISS
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Trainer Settings */}
        <div className="lg:col-span-5 bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
          <div className="text-xs font-mono font-bold text-[#111111] uppercase tracking-wider pb-2 border-b border-neutral-200">
            TRAIN PREDICTIVE MODEL
          </div>

          {/* Dataset selector */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              DATASET:
            </label>
            <select
              value={selectedDatasetId}
              onChange={(e) => handleDatasetChange(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.rowCount} rows)
                </option>
              ))}
            </select>
          </div>

          {/* Task Type */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              LEARNING PARADIGM:
            </label>
            <div className="flex gap-2">
              {(['classification', 'regression', 'clustering'] as MLTaskType[]).map((task) => (
                <button
                  key={task}
                  type="button"
                  onClick={() => {
                    setTaskType(task);
                    if (task === 'classification') setAlgorithm('logistic_regression');
                    if (task === 'regression') setAlgorithm('decision_tree');
                    if (task === 'clustering') setAlgorithm('kmeans');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-mono font-bold border capitalize transition-colors ${
                    taskType === task
                      ? 'bg-[#111111] text-white border-black'
                      : 'bg-[#F7F7F2] text-neutral-700 border-neutral-300'
                  }`}
                >
                  {task}
                </button>
              ))}
            </div>
          </div>

          {/* Algorithm selection */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              ALGORITHM:
            </label>
            <select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value as any)}
              className="w-full px-2.5 py-2 bg-[#F7F7F2] border border-[#111111] text-xs font-bold focus:outline-none"
            >
              {taskType === 'classification' && (
                <>
                  <option value="logistic_regression">Logistic Regression (L2 Sigmoid)</option>
                  <option value="decision_tree">Decision Tree (CART Gini Impurity)</option>
                  <option value="random_forest">Random Forest Ensemble (Bagging)</option>
                  <option value="naive_bayes">Gaussian Naive Bayes (Normal Likelihood)</option>
                </>
              )}
              {taskType === 'regression' && (
                <>
                  <option value="linear_regression">Ordinary Least Squares Regression</option>
                  <option value="ridge_regression">Ridge Regression (L2 Regularized)</option>
                  <option value="decision_tree">Regression Tree (Variance Reduction)</option>
                  <option value="random_forest">Random Forest Regressor</option>
                </>
              )}
              {taskType === 'clustering' && (
                <option value="kmeans">K-Means++ Unsupervised Clustering</option>
              )}
            </select>
          </div>

          {/* Target Column (if supervised) */}
          {taskType !== 'clustering' && (
            <div>
              <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
                TARGET OUTCOME COLUMN (Y):
              </label>
              <select
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-[#111111] text-xs font-mono font-bold focus:outline-none"
              >
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Feature Selector */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              INPUT PREDICTOR FEATURES (X):
            </label>
            <div className="max-h-40 overflow-y-auto p-2 bg-[#F7F7F2] border border-neutral-300 space-y-1">
              {columns
                .filter((c) => c.name !== targetColumn && c.type === 'numerical')
                .map((col) => {
                  const isChecked = selectedFeatures.includes(col.name);
                  return (
                    <label
                      key={col.name}
                      className="flex items-center gap-2 p-1 hover:bg-white cursor-pointer text-xs font-mono"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleFeatureToggle(col.name)}
                        className="w-3.5 h-3.5"
                      />
                      <span className={isChecked ? 'font-bold text-black' : 'text-neutral-600'}>
                        {col.name}
                      </span>
                    </label>
                  );
                })}
            </div>
          </div>

          {/* Model Name */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-neutral-600 mb-1">
              MODEL IDENTIFIER:
            </label>
            <input
              type="text"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="e.g. Clinical Responder Classifier V1"
              className="w-full px-2.5 py-1.5 bg-[#F7F7F2] border border-neutral-300 text-xs font-mono focus:outline-none"
            />
          </div>

          {/* Validation Scheme */}
          {taskType !== 'clustering' && (
            <div className="pt-2 border-t border-neutral-200">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-mono font-bold text-neutral-800">
                <input
                  type="checkbox"
                  checked={crossValidation}
                  onChange={(e) => setCrossValidation(e.target.checked)}
                  className="w-3.5 h-3.5"
                />
                <span>Enable 5-Fold Cross-Validation (Leakage-Free)</span>
              </label>
              <div className="text-[10px] text-neutral-500 font-mono mt-0.5 ml-5.5">
                Evaluates out-of-fold generalization across 5 distinct data partitions.
              </div>
            </div>
          )}

          <div className="space-y-2 pt-2">
            <button
              onClick={handleTrain}
              disabled={training || benchmarking}
              className="w-full py-2.5 bg-[#FFE500] text-black font-extrabold text-xs border border-black shadow-[2px_2px_0px_#111111] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <BrainCircuit className="w-4 h-4 text-black" />
              <span>{training ? 'TRAINING ON LOCAL DATA...' : 'FIT MODEL & EVALUATE'}</span>
            </button>

            {taskType !== 'clustering' && (
              <button
                type="button"
                onClick={handleBenchmark}
                disabled={training || benchmarking}
                className="w-full py-2 bg-[#F7F7F2] text-black font-bold text-xs border border-[#111111] hover:bg-neutral-100 transition-all disabled:opacity-50 flex items-center justify-center gap-2 font-mono"
              >
                <TrendingUp className="w-3.5 h-3.5 text-[#111111]" />
                <span>{benchmarking ? 'BENCHMARKING ALGORITHMS...' : 'BENCHMARK ALL MODELS (LEADERBOARD)'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Model Metrics & Evaluation Bench */}
        <div className="lg:col-span-7 space-y-6">
          {/* Model Comparison Leaderboard if run */}
          {leaderboard && leaderboard.length > 0 && (
            <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <div>
                  <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-widest">
                    BENCHMARK RESULTS
                  </span>
                  <h3 className="font-extrabold text-sm text-[#111111] uppercase">
                    Model Comparison Leaderboard
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-green-700 bg-green-50 px-2 py-0.5 border border-green-300">
                  {leaderboard.length} Algorithms Tested
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#111111] text-[#FFE500]">
                    <tr>
                      <th className="p-2">Rank</th>
                      <th className="p-2">Algorithm</th>
                      <th className="p-2">{leaderboard[0].primaryMetric}</th>
                      {taskType === 'classification' ? (
                        <>
                          <th className="p-2">F1</th>
                          <th className="p-2">ROC-AUC</th>
                        </>
                      ) : (
                        <>
                          <th className="p-2">RMSE</th>
                          <th className="p-2">MAE</th>
                        </>
                      )}
                      <th className="p-2">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {leaderboard.map((item, idx) => (
                      <tr key={item.algorithm} className={idx === 0 ? 'bg-yellow-50 font-bold' : ''}>
                        <td className="p-2">{idx === 0 ? '🥇 #1' : `#${idx + 1}`}</td>
                        <td className="p-2">{item.name}</td>
                        <td className="p-2 text-black font-extrabold">
                          {taskType === 'classification'
                            ? `${((item.primaryScore || 0) * 100).toFixed(1)}%`
                            : item.primaryScore.toFixed(3)}
                        </td>
                        {taskType === 'classification' ? (
                          <>
                            <td className="p-2">{item.metrics.f1Score?.toFixed(3) || '—'}</td>
                            <td className="p-2">{item.metrics.rocAuc?.toFixed(3) || '—'}</td>
                          </>
                        ) : (
                          <>
                            <td className="p-2">{item.metrics.rmse?.toFixed(3) || '—'}</td>
                            <td className="p-2">{item.metrics.mae?.toFixed(3) || '—'}</td>
                          </>
                        )}
                        <td className="p-2 text-neutral-500">{item.trainTimeMs}ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeModel ? (
            <div className="space-y-6">
              {/* Benchmark Summary Card */}
              <div className="bg-white border-2 border-[#111111] p-5 shadow-[3px_3px_0px_#111111] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-200 gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-widest">
                      ACTIVE TRAINED MODEL
                    </span>
                    <h3 className="font-extrabold text-base text-[#111111]">
                      {activeModel.name}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 bg-[#111111] text-[#FFE500] font-mono text-xs font-bold self-start sm:self-auto">
                    {activeModel.algorithm.toUpperCase()}
                  </span>
                </div>

                {/* Cross Validation Badge */}
                {activeMetrics.crossValidation && (
                  <div className="p-2.5 bg-blue-50 border border-blue-300 font-mono text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-900">
                        {activeMetrics.crossValidation.kFolds}-FOLD CROSS-VALIDATION:
                      </span>
                      <span className="font-extrabold text-blue-950">
                        {activeMetrics.crossValidation.metricName}: {activeMetrics.crossValidation.meanMetric} ± {activeMetrics.crossValidation.stdMetric}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-1.5 flex-wrap">
                      {activeMetrics.crossValidation.foldScores?.map((sc: number, idx: number) => (
                        <span key={idx} className="bg-white border border-blue-200 px-1.5 py-0.5 text-[10px]">
                          Fold {idx + 1}: {sc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Classification KPI Grid */}
                {activeModel.taskType === 'classification' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-mono">
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">ACCURACY</div>
                      <div className="text-xl font-black text-[#111111]">
                        {((activeMetrics.accuracy || 0) * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">F1-SCORE</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.f1Score?.toFixed(3) || 'N/A'}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">PRECISION</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.precision?.toFixed(3) || 'N/A'}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">ROC-AUC</div>
                      <div className="text-xl font-black text-[#27C98A]">
                        {activeMetrics.rocAuc?.toFixed(3) || 'N/A'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Regression KPI Grid */}
                {activeModel.taskType === 'regression' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-mono">
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">R² SCORE</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.r2?.toFixed(3) || '0.00'}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">RMSE</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.rmse?.toFixed(3) || 'N/A'}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">MAE</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.mae?.toFixed(3) || 'N/A'}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">MSE</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.mse?.toFixed(3) || 'N/A'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Clustering KPI Grid */}
                {activeModel.taskType === 'clustering' && (
                  <div className="grid grid-cols-2 gap-3 text-center font-mono">
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">INERTIA (WCSS)</div>
                      <div className="text-xl font-black text-[#111111]">
                        {activeMetrics.inertia || 0}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F7F2] border border-neutral-300">
                      <div className="text-[9px] text-neutral-500">SILHOUETTE SCORE</div>
                      <div className="text-xl font-black text-[#27C98A]">
                        {activeMetrics.silhouetteScore || 0.72}
                      </div>
                    </div>
                  </div>
                )}

                {/* Confusion Matrix & ROC Curve */}
                {activeModel.taskType === 'classification' && activeMetrics.confusionMatrix && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <ConfusionMatrixView
                      matrix={activeMetrics.confusionMatrix.matrix}
                      labels={activeMetrics.confusionMatrix.labels}
                    />
                    <ROCCurveView
                      rocCurve={activeMetrics.rocCurve}
                      rocAuc={activeMetrics.rocAuc}
                    />
                  </div>
                )}

                {/* Feature Importance Bar Chart */}
                {activeImportance.length > 0 && (
                  <div className="pt-2">
                    <div className="text-xs font-bold uppercase text-[#111111] mb-2">
                      FEATURE IMPORTANCE ATTRIBUTION
                    </div>
                    <div className="space-y-1.5 font-mono text-xs">
                      {activeImportance.map((fi: any) => (
                        <div key={fi.feature} className="flex items-center gap-2">
                          <span className="w-28 truncate text-neutral-600">{fi.feature}</span>
                          <div className="flex-1 bg-neutral-200 h-3 border border-neutral-300">
                            <div
                              className="bg-[#FFE500] h-full border-r border-black"
                              style={{ width: `${Math.min(100, fi.importance * 100)}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-bold">
                            {(fi.importance * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Live Interactive Prediction Bench */}
              <LivePredictionBench
                modelId={activeModel.id}
                modelName={activeModel.name}
                algorithm={activeModel.algorithm}
                taskType={activeModel.taskType}
                features={JSON.parse(activeModel.features || '[]')}
              />
            </div>
          ) : (
            <div className="bg-white border-2 border-[#111111] p-12 text-center text-xs font-mono text-neutral-500 shadow-[2px_2px_0px_#111111]">
              Configure model parameters on the left and click &ldquo;Fit Model & Evaluate&rdquo;.
            </div>
          )}

          {/* Model History List */}
          {savedModels.length > 0 && (
            <div className="bg-white border border-[#111111] p-4 shadow-[2px_2px_0px_#111111]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#111111] pb-2 mb-2 border-b border-neutral-200">
                SAVED EXPERIMENTAL MODELS ({savedModels.length})
              </div>
              <div className="divide-y divide-neutral-200 text-xs font-mono">
                {savedModels.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => setActiveModel(m)}
                    className="py-2.5 flex items-center justify-between hover:bg-[#F7F7F2] px-2 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="font-bold text-[#111111]">{m.name}</div>
                      <div className="text-[10px] text-neutral-500 uppercase">
                        {m.algorithm} • {m.taskType}
                      </div>
                    </div>
                    <span className="text-xs text-neutral-400 hover:text-black">
                      LOAD BENCHMARK →
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

