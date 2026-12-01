/**
 * High-resolution SVG Serialization & Raster Conversion Utilities
 * Shared cleanly by Figure Studio (SVG/PNG/TIFF/PDF) and Report Generator (PDF/DOCX/HTML).
 */

export function serializeSvgElement(svgEl: SVGSVGElement): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const vb = svgEl.getAttribute('viewBox') || `0 0 ${svgEl.clientWidth || 620} ${svgEl.clientHeight || 420}`;
  const [, , vbW, vbH] = vb.split(/\s+/).map(Number);
  const w = vbW || svgEl.clientWidth || 620;
  const h = vbH || svgEl.clientHeight || 420;

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  clone.setAttribute('viewBox', `0 0 ${w} ${h}`);

  const serializer = new XMLSerializer();
  return serializer.serializeToString(clone);
}

export function svgElementToPngDataUrl(
  svgEl: SVGSVGElement,
  scale = 4
): Promise<{ dataUrl: string; width: number; height: number; svgString: string }> {
  return new Promise((resolve, reject) => {
    const svgString = serializeSvgElement(svgEl);
    const vb = svgEl.getAttribute('viewBox') || '0 0 620 420';
    const parts = vb.split(/\s+/).map(Number);
    const baseW = parts[2] || svgEl.clientWidth || 620;
    const baseH = parts[3] || svgEl.clientHeight || 420;

    const canvasW = Math.round(baseW * scale);
    const canvasH = Math.round(baseH * scale);

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas 2D context unavailable'));
      return;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const img = new window.Image();
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      try {
        ctx.drawImage(img, 0, 0, canvasW, canvasH);
        const dataUrl = canvas.toDataURL('image/png');
        URL.revokeObjectURL(url);
        resolve({ dataUrl, width: baseW, height: baseH, svgString });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
