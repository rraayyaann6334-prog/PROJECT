// Publication Presets and Color Schemes for Research Figures

export interface JournalPreset {
  id: string;
  name: string;
  publisher: string;
  fontFamily: string;
  singleColWidthMm: number;
  doubleColWidthMm: number;
  defaultHeightMm: number;
  fontSizeTitle: number;
  fontSizeAxis: number;
  fontSizeTick: number;
  lineWidth: number;
  tickLength: number;
  formatGuidelines: string;
}

export const JOURNAL_PRESETS: Record<string, JournalPreset> = {
  nature: {
    id: 'nature',
    name: 'Nature Portfolio',
    publisher: 'Springer Nature',
    fontFamily: 'Helvetica, Arial, sans-serif',
    singleColWidthMm: 89,
    doubleColWidthMm: 183,
    defaultHeightMm: 80,
    fontSizeTitle: 9,
    fontSizeAxis: 8,
    fontSizeTick: 7,
    lineWidth: 0.75,
    tickLength: 3,
    formatGuidelines: 'Max 89 mm (single) or 183 mm (double). Arial or Helvetica 7-8pt. Vector lines 0.5-0.75 pt.',
  },
  science: {
    id: 'science',
    name: 'Science (AAAS)',
    publisher: 'American Association for the Advancement of Science',
    fontFamily: 'Helvetica, Arial, sans-serif',
    singleColWidthMm: 55,
    doubleColWidthMm: 115,
    defaultHeightMm: 85,
    fontSizeTitle: 9,
    fontSizeAxis: 8,
    fontSizeTick: 7,
    lineWidth: 0.75,
    tickLength: 3,
    formatGuidelines: '55 mm (single) or 115 mm (double) or 178 mm (full). Sans-serif 7-9pt.',
  },
  cell: {
    id: 'cell',
    name: 'Cell Press',
    publisher: 'Elsevier',
    fontFamily: 'Arial, sans-serif',
    singleColWidthMm: 85,
    doubleColWidthMm: 174,
    defaultHeightMm: 85,
    fontSizeTitle: 9,
    fontSizeAxis: 8,
    fontSizeTick: 7,
    lineWidth: 0.75,
    tickLength: 3.5,
    formatGuidelines: '85 mm single, 114 mm 1.5-col, 174 mm double. Arial font.',
  },
  ieee: {
    id: 'ieee',
    name: 'IEEE Transactions',
    publisher: 'IEEE',
    fontFamily: 'Times New Roman, serif',
    singleColWidthMm: 88.9,
    doubleColWidthMm: 182,
    defaultHeightMm: 75,
    fontSizeTitle: 9.5,
    fontSizeAxis: 8.5,
    fontSizeTick: 7.5,
    lineWidth: 0.8,
    tickLength: 3,
    formatGuidelines: '3.5 in (88.9 mm) single column. Times New Roman or Helvetica, 8-10 pt.',
  },
  lancet: {
    id: 'lancet',
    name: 'The Lancet',
    publisher: 'Elsevier',
    fontFamily: 'Helvetica, Arial, sans-serif',
    singleColWidthMm: 84,
    doubleColWidthMm: 176,
    defaultHeightMm: 80,
    fontSizeTitle: 9,
    fontSizeAxis: 8,
    fontSizeTick: 7,
    lineWidth: 0.7,
    tickLength: 3,
    formatGuidelines: '84 mm single column, 176 mm double column. High-contrast clinical clarity.',
  },
  minimal_academic: {
    id: 'minimal_academic',
    name: 'Swiss Brutalist Academic',
    publisher: 'Open Research Standard',
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
    singleColWidthMm: 95,
    doubleColWidthMm: 190,
    defaultHeightMm: 90,
    fontSizeTitle: 10,
    fontSizeAxis: 8.5,
    fontSizeTick: 7.5,
    lineWidth: 1.0,
    tickLength: 4,
    formatGuidelines: 'High contrast black and white with vivid categorical accents. Precise tick marks.',
  },
};

export interface ColorPalette {
  id: string;
  name: string;
  type: 'categorical' | 'sequential' | 'diverging';
  colors: string[];
  description: string;
}

export const COLOR_PALETTES: Record<string, ColorPalette> = {
  viridis: {
    id: 'viridis',
    name: 'Viridis',
    type: 'sequential',
    colors: ['#440154', '#482878', '#3e4989', '#31688e', '#26828e', '#1f9e89', '#35b779', '#6ece58', '#b5de2b', '#fde725'],
    description: 'Perceptually uniform, colorblind-friendly standard for scientific figures.',
  },
  cividis: {
    id: 'cividis',
    name: 'Cividis',
    type: 'sequential',
    colors: ['#00204d', '#1b3260', '#3b4573', '#5c5a85', '#7f7194', '#a18a9e', '#c4a6a5', '#e4c5a9', '#ffe4ad'],
    description: 'Optimized for normal vision and red-green color-vision deficiency.',
  },
  magma: {
    id: 'magma',
    name: 'Magma',
    type: 'sequential',
    colors: ['#000004', '#180f3d', '#440f76', '#721f81', '#9e2f7f', '#cd4071', '#f1605d', '#fd9668', '#feca8d', '#fcfdbf'],
    description: 'Deep purple to bright yellow, excellent contrast on light backgrounds.',
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma',
    type: 'sequential',
    colors: ['#0d0887', '#46039f', '#7201a8', '#9c179e', '#bd3786', '#d8576b', '#ed7953', '#fb9f3a', '#fdca26', '#f0f921'],
    description: 'Vivid violet to pink to bright yellow for distinct density gradients.',
  },
  nature_classic: {
    id: 'nature_classic',
    name: 'Nature Categorical',
    type: 'categorical',
    colors: ['#E64B35', '#4DBBD5', '#00A087', '#3C5488', '#F39B7F', '#8491B4', '#91D1C2', '#DC0000', '#7E6148'],
    description: 'Official Nature Publishing Group categorical palette.',
  },
  science_classic: {
    id: 'science_classic',
    name: 'Science Categorical',
    type: 'categorical',
    colors: ['#3B4992', '#EE0000', '#008B45', '#631879', '#008280', '#BB0021', '#5F559B', '#A20056', '#808180'],
    description: 'Official AAAS Science categorical palette.',
  },
  researchmate_brutalist: {
    id: 'researchmate_brutalist',
    name: 'ResearchMate Brutalist',
    type: 'categorical',
    colors: ['#111111', '#FFE500', '#27C98A', '#E63946', '#2A9D8F', '#E76F51', '#457B9D', '#1D3557'],
    description: 'Signature Swiss brutalist contrast with scientific yellow and green accents.',
  },
  grayscale: {
    id: 'grayscale',
    name: 'Publication Grayscale',
    type: 'sequential',
    colors: ['#111111', '#333333', '#555555', '#777777', '#999999', '#BBBBBB', '#DDDDDD'],
    description: 'High contrast black, dark greys and light greys for monochrome print journals.',
  },
};

