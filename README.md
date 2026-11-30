# ResearchMate | Local Scientific Visualization & Research Platform

> **100% Localhost Execution • Zero Cloud Databases • Sovereign Data Privacy**  
> An integrated scientific research workbench for dataset inspection, statistical hypothesis testing, machine learning evaluation, publication figure studio, and manuscript generation.

---

## 🔬 Core Architectural Principles

- **Local PC Execution**: Runs entirely on your personal computer at `http://localhost:3000`.
- **Zero External Data Leaks**: Research datasets, patient data, and genomic sequences are never uploaded to remote servers.
- **Embedded Database**: Local SQLite managed through Prisma ORM (`./data/researchmate.db`).
- **Local Filesystem Storage**: Raw datasets (`./data/datasets`), figures (`./data/figures`), and reports (`./data/reports`) stored directly on your drive.
- **Provider-Independent AI Architecture**: Connects to local Ollama (`http://localhost:11434`) when running; automatically falls back to an offline deterministic scientific reasoning engine when offline.

---

## 🎨 Swiss Editorial & Brutalist Scientific Design

Built following high-contrast Swiss typography and minimalist brutalist principles:
- **Palette**: Yellow (`#FFE500`), Obsidian (`#111111`), Off-White (`#F7F7F2`), Pure White (`#FFFFFF`), Emerald (`#27C98A`), and Charcoal (`#777777`).
- **Typography**: Clean high-contrast sans-serif headers, tabular figures, monospace stat values (`font-mono`), and serif formatting for publication drafts.
- **Publication Rules**: Hardcoded journal specifications for **Nature Portfolio**, **Science (AAAS)**, **Cell Press**, **IEEE Transactions**, and **The Lancet** (e.g. 89 mm single column, 183 mm double column).

---

## 🛠️ Complete Application Modules

1. **Landing Page (`/`)**: High-contrast Swiss editorial entrance highlighting local privacy, offline promise, and architecture.
2. **Local Dashboard (`/dashboard`)**: Storage footprint, total projects, total datasets, local SQLite status, Ollama health check, and one-click starter study loaders.
3. **Research Projects (`/projects`)**: Project vault with live search, field-of-study filters, journal badges, and full JSON bundle backups.
4. **Create Project (`/projects/new`)**: Project wizard with journal presets, fields of study, and pre-formatted starter datasets.
5. **Dataset Upload & Manager (`/projects/[id]/datasets`)**: Drag & drop CSV/Excel upload with delimiter detection and data quality grading.
6. **Dataset Explorer (`/projects/[id]/datasets/[datasetId]`)**: Fast virtualized data grid with pagination, sorting, search, column distribution statistics (Mean, Median, SD, IQR, Skewness, Outlier count), and data quality audits.
7. **Data Cleaning Workspace (`/projects/[id]/datasets/[datasetId]/clean`)**: Pipeline builder for missing value imputation (mean/median/mode/drop), outlier treatment (1.5×IQR filter/cap), feature scaling (Z-score/MinMax), and non-destructive version creation.
8. **Statistical Analysis Workspace (`/projects/[id]/analysis`)**: Automated recommendation engine, Welch's t-test, paired t-test, One-way ANOVA with Tukey HSD post-hoc comparisons, Mann-Whitney U, Pearson/Spearman correlation, OLS linear regression, and formatted APA reporting statements.
9. **Research Figure Studio (`/projects/[id]/figures`)**: High-precision vector charts (Scatter + OLS fit line, Box plot + jitter, Grouped bar + SEM error bars, Correlation heatmap, Volcano plot, Histogram + KDE), Nature/Science presets, Viridis/Cividis palettes, p-value brackets, and Vector SVG, 300 DPI PNG, 600 DPI PNG, and PDF exports.
10. **Machine Learning Evaluation Lab (`/projects/[id]/ml`)**: Classification, regression, and clustering (Logistic Regression, Decision Tree CART, Random Forest, K-Means), Accuracy, Precision, Recall, F1, Confusion Matrix heatmap, ROC Curve with AUC, Feature Importance ranking, and an Interactive Live Prediction Bench.
11. **AI Research Assistant (`/projects/[id]/ai`)**: Local Ollama support + offline deterministic heuristic scientific reasoning engine with prompt templates for structured abstracts, hypotheses, protocol critiques, and LaTeX equations.
12. **Research Report Generator (`/projects/[id]/report`)**: Full academic manuscript layout with abstract, methodology, embedded datasets, statistical results, embedded vector figures, discussion, references, and exports to Print/PDF, Markdown, LaTeX, and HTML.
13. **Local Storage Management (`/storage`)**: Storage footprint breakdown, exact host filesystem paths, table row counts, and SQLite `VACUUM` maintenance.
14. **Settings (`/settings`)**: Ollama endpoint, model selector, connection test, journal preset default, DPI settings, and optional local PIN lock.

---

## 🚀 Running ResearchMate Locally

### Prerequisites
- Node.js 18+ (tested on Node v26)
- npm

### Installation & Startup
\`\`\`bash
# 1. Install dependencies
npm install

# 2. Push SQLite schema to local database
npx prisma db push

# 3. Start local server
npm run dev
\`\`\`

Open your browser at:
\`\`\`
http://localhost:3000
\`\`\`
