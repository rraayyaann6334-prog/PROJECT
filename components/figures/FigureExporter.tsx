'use client';

import React, { useState } from 'react';
import { FileCode, Image, FileText, Check } from 'lucide-react';
import { jsPDF } from 'jspdf';

interface FigureExporterProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  figureTitle?: string;
}

function canvasToTIFFBlob(canvas: HTMLCanvasElement, dpi = 300): Blob {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get canvas 2d context');
  const imgData = ctx.getImageData(0, 0, width, height).data;

  // Raw RGB bytes
  const rgbData = new Uint8Array(width * height * 3);
  let srcIdx = 0;
  let dstIdx = 0;
  for (let i = 0; i < width * height; i++) {
    rgbData[dstIdx++] = imgData[srcIdx++]; // R
    rgbData[dstIdx++] = imgData[srcIdx++]; // G
    rgbData[dstIdx++] = imgData[srcIdx++]; // B
    srcIdx++; // skip Alpha
  }

  // TIFF little endian header & IFD
  const numTags = 12;
  const ifdSize = 2 + numTags * 12 + 4;
  const extraDataOffset = 8 + ifdSize;
  const bitsPerSampleOffset = extraDataOffset; // 6 bytes: [8, 8, 8]
  const xResOffset = bitsPerSampleOffset + 6; // 8 bytes: dpi / 1
  const yResOffset = xResOffset + 8; // 8 bytes: dpi / 1
  const stripOffset = yResOffset + 8;
  const totalSize = stripOffset + rgbData.length;

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  // Header: II (little-endian), 42, offset 8
  view.setUint16(0, 0x4949, false);
  view.setUint16(2, 42, true);
  view.setUint32(4, 8, true);

  // IFD
  let ifdOffset = 8;
  view.setUint16(ifdOffset, numTags, true);
  ifdOffset += 2;

  function writeTag(tag: number, type: number, count: number, valOrOffset: number) {
    view.setUint16(ifdOffset, tag, true);
    view.setUint16(ifdOffset + 2, type, true);
    view.setUint32(ifdOffset + 4, count, true);
    view.setUint32(ifdOffset + 8, valOrOffset, true);
    ifdOffset += 12;
  }

  // 1: ImageWidth
  writeTag(256, 4, 1, width);
  // 2: ImageLength
  writeTag(257, 4, 1, height);
  // 3: BitsPerSample
  writeTag(258, 3, 3, bitsPerSampleOffset);
  // 4: Compression (1 = uncompressed)
  writeTag(259, 3, 1, 1);
  // 5: PhotometricInterpretation (2 = RGB)
  writeTag(262, 3, 1, 2);
  // 6: StripOffsets
  writeTag(273, 4, 1, stripOffset);
  // 7: SamplesPerPixel
  writeTag(277, 3, 1, 3);
  // 8: RowsPerStrip
  writeTag(278, 4, 1, height);
  // 9: StripByteCounts
  writeTag(279, 4, 1, rgbData.length);
  // 10: XResolution
  writeTag(282, 5, 1, xResOffset);
  // 11: YResolution
  writeTag(283, 5, 1, yResOffset);
  // 12: ResolutionUnit (2 = inch)
  writeTag(296, 3, 1, 2);

  // Next IFD = 0
  view.setUint32(ifdOffset, 0, true);

  // Write BitsPerSample [8, 8, 8]
  view.setUint16(bitsPerSampleOffset, 8, true);
  view.setUint16(bitsPerSampleOffset + 2, 8, true);
  view.setUint16(bitsPerSampleOffset + 4, 8, true);

  // Write XResolution & YResolution (RATIONAL = 2 uint32s: dpi, 1)
  view.setUint32(xResOffset, dpi, true);
  view.setUint32(xResOffset + 4, 1, true);
  view.setUint32(yResOffset, dpi, true);
  view.setUint32(yResOffset + 4, 1, true);

  // Copy RGB raster data into buffer
  new Uint8Array(buffer, stripOffset).set(rgbData);

  return new Blob([buffer], { type: 'image/tiff' });
}

export default function FigureExporter({ svgRef, figureTitle = 'figure' }: FigureExporterProps) {
  const [downloading, setDownloading] = useState<string | null>(null);

  const getCleanFileName = (ext: string) => {
    return `${figureTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.${ext}`;
  };

  // 1. Export Vector SVG
  const exportSVG = () => {
    if (!svgRef.current) return;
    setDownloading('svg');
    const svgElement = svgRef.current;
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgElement);

    if (!source.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    if (!source.match(/^<svg[^>]+xmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink"/)) {
      source = source.replace(/^<svg/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
    }

    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = getCleanFileName('svg');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setTimeout(() => setDownloading(null), 1000);
  };

  // 2. Export Raster PNG
  const exportPNG = (dpi = 300) => {
    if (!svgRef.current) return;
    setDownloading(`png-${dpi}`);

    const svg = svgRef.current;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);

    const scaleFactor = dpi / 96;
    const width = (svg.clientWidth || 600) * scaleFactor;
    const height = (svg.clientHeight || 420) * scaleFactor;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    const img = new window.Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = getCleanFileName('png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => setDownloading(null), 1000);
    };
    img.src = url;
  };

  // 3. Export Native TIFF (Publication Standard 300 DPI)
  const exportTIFF = (dpi = 300) => {
    if (!svgRef.current) return;
    setDownloading('tiff');

    const svg = svgRef.current;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);

    const scaleFactor = dpi / 96;
    const width = Math.floor((svg.clientWidth || 600) * scaleFactor);
    const height = Math.floor((svg.clientHeight || 420) * scaleFactor);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    const img = new window.Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      try {
        const tiffBlob = canvasToTIFFBlob(canvas, dpi);
        const tiffUrl = URL.createObjectURL(tiffBlob);
        const link = document.createElement('a');
        link.href = tiffUrl;
        link.download = getCleanFileName('tiff');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(tiffUrl);
      } catch (err) {
        console.error('TIFF generation error:', err);
      } finally {
        setTimeout(() => setDownloading(null), 1000);
      }
    };
    img.src = url;
  };

  // 4. Export PDF
  const exportPDF = () => {
    if (!svgRef.current) return;
    setDownloading('pdf');

    const svg = svgRef.current;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);

    const canvas = document.createElement('canvas');
    const width = (svg.clientWidth || 600) * 2;
    const height = (svg.clientHeight || 420) * 2;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    const img = new window.Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({
        orientation: width > height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.text(figureTitle, 15, 15);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(100);
      pdf.text('Generated via ResearchMate Local Scientific Platform (300 DPI)', 15, 22);

      pdf.addImage(imgData, 'PNG', 15, 28, 180, (180 * height) / width);
      pdf.save(getCleanFileName('pdf'));
      setTimeout(() => setDownloading(null), 1000);
    };
    img.src = url;
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* SVG Download */}
      <button
        onClick={exportSVG}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#111111] text-xs font-bold border border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        title="Download lossless vector SVG for direct journal submission"
      >
        {downloading === 'svg' ? (
          <Check className="w-3.5 h-3.5 text-[#27C98A]" />
        ) : (
          <FileCode className="w-3.5 h-3.5 text-[#111111]" />
        )}
        <span>VECTOR SVG</span>
      </button>

      {/* 300 DPI PNG */}
      <button
        onClick={() => exportPNG(300)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#111111] text-xs font-bold border border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        title="Export publication raster 300 DPI PNG"
      >
        {downloading === 'png-300' ? (
          <Check className="w-3.5 h-3.5 text-[#27C98A]" />
        ) : (
          <Image className="w-3.5 h-3.5 text-[#111111]" />
        )}
        <span>PNG (300 DPI)</span>
      </button>

      {/* TIFF Export */}
      <button
        onClick={() => exportTIFF(300)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#111111] text-xs font-bold border border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all font-mono"
        title="Export publication standard 300 DPI uncompressed TIFF"
      >
        {downloading === 'tiff' ? (
          <Check className="w-3.5 h-3.5 text-[#27C98A]" />
        ) : (
          <Image className="w-3.5 h-3.5 text-[#111111]" />
        )}
        <span>TIFF (300 DPI)</span>
      </button>

      {/* PDF Export */}
      <button
        onClick={exportPDF}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white text-xs font-bold border border-[#111111] shadow-[2px_2px_0px_#FFE500] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
        title="Generate publication PDF figure page"
      >
        {downloading === 'pdf' ? (
          <Check className="w-3.5 h-3.5 text-[#27C98A]" />
        ) : (
          <FileText className="w-3.5 h-3.5 text-[#FFE500]" />
        )}
        <span>EXPORT PDF</span>
      </button>
    </div>
  );
}
