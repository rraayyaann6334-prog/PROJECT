'use client';

import React from 'react';

interface ConfusionMatrixViewProps {
  matrix?: number[][]; // [actual][predicted]
  labels?: string[];
}

export default function ConfusionMatrixView({ matrix, labels }: ConfusionMatrixViewProps) {
  if (!matrix || matrix.length === 0 || !labels || labels.length === 0) {
    return (
      <div className="inline-block bg-[#FDFDF9] border border-[#111111] p-4 text-center font-mono text-xs text-[#777777]">
        No confusion matrix data recorded for this model.
      </div>
    );
  }

  // Calculate totals and verify matrix sum
  const total = matrix.reduce((acc, row) => acc + row.reduce((a, b) => a + b, 0), 0);
  const maxVal = Math.max(...matrix.flatMap((r) => r));

  const isBinary = labels.length === 2;
  const tn = isBinary ? matrix[0]?.[0] ?? 0 : 0;
  const fp = isBinary ? matrix[0]?.[1] ?? 0 : 0;
  const fn = isBinary ? matrix[1]?.[0] ?? 0 : 0;
  const tp = isBinary ? matrix[1]?.[1] ?? 0 : 0;

  return (
    <div className="inline-block bg-white border border-[#111111] p-3 shadow-[2px_2px_0px_#111111]">
      <div className="text-xs font-bold uppercase tracking-wider text-[#111111] mb-2 flex items-center justify-between">
        <span>CONFUSION MATRIX (ACTUAL VS PREDICTED)</span>
        <span className="text-[10px] font-mono text-[#777777] font-bold">N = {total} (Holdout)</span>
      </div>

      <div className="overflow-x-auto">
        <table className="border-collapse text-xs w-full">
          <thead>
            <tr>
              <th className="p-1.5 text-[10px] font-mono text-[#777777] border-b border-r border-[#111111] bg-[#F7F7F2]">
                ACTUAL ↓ \ PRED →
              </th>
              {labels.map((lbl, idx) => (
                <th
                  key={idx}
                  className="p-1.5 font-bold text-center border-b border-[#111111] bg-[#F7F7F2] min-w-[75px]"
                >
                  {lbl}
                </th>
              ))}
              <th className="p-1.5 font-bold text-center border-b border-[#111111] bg-[#EFEFEA] text-[10px] font-mono">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {labels.map((actLabel, rowIdx) => {
              const rowSum = matrix[rowIdx]?.reduce((a, b) => a + b, 0) || 1;
              return (
                <tr key={rowIdx}>
                  <td className="p-1.5 font-bold border-r border-[#111111] bg-[#F7F7F2] text-left">
                    {actLabel}
                  </td>
                  {labels.map((predLabel, colIdx) => {
                    const count = matrix[rowIdx]?.[colIdx] || 0;
                    const isDiagonal = rowIdx === colIdx;
                    const rowFraction = count / rowSum;
                    const overallFraction = total > 0 ? count / total : 0;
                    const bgStyle = isDiagonal
                      ? `rgba(39, 201, 138, ${Math.max(0.18, count / (maxVal || 1))})`
                      : count > 0
                      ? `rgba(230, 57, 70, ${Math.max(0.18, count / (maxVal || 1))})`
                      : '#FFFFFF';

                    return (
                      <td
                        key={colIdx}
                        className="p-2 border border-[#DCDCD6] text-center font-mono font-bold"
                        style={{ backgroundColor: bgStyle }}
                      >
                        <div className="text-sm text-[#111111]">{count}</div>
                        <div className="text-[9px] text-[#555555]">
                          Row: {(rowFraction * 100).toFixed(0)}%
                        </div>
                        <div className="text-[8px] text-[#888888]">
                          Tot: {(overallFraction * 100).toFixed(0)}%
                        </div>
                      </td>
                    );
                  })}
                  <td className="p-2 border border-[#DCDCD6] text-center font-mono font-bold bg-[#FDFDF9]">
                    {rowSum}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isBinary && (
        <div className="mt-2.5 pt-2 border-t border-[#DCDCD6] grid grid-cols-4 gap-1.5 font-mono text-[9px] text-center">
          <div className="bg-[#EAFBF3] p-1 border border-[#BCEEDA]">
            <span className="text-[#1D8354] block font-bold">TP</span>
            <span className="text-black font-extrabold">{tp}</span>
          </div>
          <div className="bg-[#EAFBF3] p-1 border border-[#BCEEDA]">
            <span className="text-[#1D8354] block font-bold">TN</span>
            <span className="text-black font-extrabold">{tn}</span>
          </div>
          <div className="bg-[#FEECEC] p-1 border border-[#F8C4C4]">
            <span className="text-[#C5221F] block font-bold">FP</span>
            <span className="text-black font-extrabold">{fp}</span>
          </div>
          <div className="bg-[#FEECEC] p-1 border border-[#F8C4C4]">
            <span className="text-[#C5221F] block font-bold">FN</span>
            <span className="text-black font-extrabold">{fn}</span>
          </div>
        </div>
      )}

      <div className="mt-2 text-[10px] font-mono text-[#666666] flex items-center justify-between">
        <span className="text-[#27C98A] font-bold">■ Green: Correct classifications</span>
        <span className="text-[#E63946] font-bold">■ Red: Misclassifications</span>
      </div>
    </div>
  );
}
