import { NextRequest, NextResponse } from 'next/server';
import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ShadingType,
  BorderStyle,
} from 'docx';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const body = await req.json();

    const {
      title = 'Scientific Research Manuscript',
      authors = 'Dr. Alex Mercer, PhD; Computational Research Group',
      affiliation = 'Institute for Advanced Quantitative Sciences, Local Lab',
      correspondingAuthor = {},
      researchCategory = 'Clinical Medicine & Pharmacology',
      studyDesign = 'Randomized Controlled Trial (RCT, Double-Blind)',
      template = 'Nature Portfolio Academic Manuscript',
      citationStyle = 'APA 7th Edition',
      activeSections = {},
      abstract = '',
      keywords = [],
      introduction = '',
      literatureReview = '',
      researchGap = '',
      objectives = '',
      hypotheses = '',
      materialsMethods = '',
      studyDesignText = '',
      datasetDescription = '',
      datasetsTable = [],
      sampleCharacteristicsTable = [],
      variableDictionaryTable = [],
      statisticalAnalysis = [],
      results = '',
      figures = [],
      mlModels = [],
      discussion = '',
      limitations = '',
      conclusion = '',
      references = [],
    } = body;

    const isEnabled = (secId: string) => {
      if (activeSections && typeof activeSections[secId] === 'boolean') {
        return activeSections[secId];
      }
      return true; // default true if not specified
    };

    const createHeading1 = (text: string) =>
      new Paragraph({
        text,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 320, after: 120 },
      });

    const createHeading2 = (text: string) =>
      new Paragraph({
        text,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 100 },
      });

    const createParagraphs = (content: string) => {
      const paragraphs = (content || 'Not specified.')
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean);

      return paragraphs.map(
        (text) =>
          new Paragraph({
            children: [
              new TextRun({
                text,
                size: 22, // 11pt
                font: 'Calibri',
              }),
            ],
            spacing: { after: 140, line: 360 }, // 1.5 line spacing
          })
      );
    };

    const createTable = (headers: string[], rows: (string | number)[][]) => {
      const headerRow = new TableRow({
        tableHeader: true,
        children: headers.map(
          (h) =>
            new TableCell({
              shading: { fill: 'F2F2F2', type: ShadingType.CLEAR },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: h, bold: true, size: 20, font: 'Calibri' })],
                  spacing: { before: 80, after: 80 },
                }),
              ],
            })
        ),
      });

      const dataRows = rows.map(
        (r) =>
          new TableRow({
            children: r.map(
              (c) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: String(c !== undefined && c !== null ? c : '—'), size: 19, font: 'Calibri' })],
                      spacing: { before: 60, after: 60 },
                    }),
                  ],
                })
            ),
          })
      );

      return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows],
      });
    };

    const children: (Paragraph | Table)[] = [];

    // ================= 1. TITLE PAGE =================
    if (isEnabled('titlePage')) {
      children.push(
        new Paragraph({
          text: title,
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER,
          spacing: { before: 200, after: 140 },
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: authors,
              bold: true,
              size: 24, // 12pt
              font: 'Calibri',
            }),
          ],
          spacing: { after: 80 },
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: affiliation,
              italics: true,
              size: 20, // 10pt
              color: '555555',
              font: 'Calibri',
            }),
          ],
          spacing: { after: 200 },
        })
      );

      // Correspondence Box
      if (correspondingAuthor?.name || correspondingAuthor?.email) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: 'Corresponding Author: ', bold: true, size: 19 }),
              new TextRun({ text: `${correspondingAuthor.name || 'Dr. Alex Mercer, PhD'} (${correspondingAuthor.email || 'mercer@quantsci.edu'}) | `, size: 19 }),
              new TextRun({ text: `ORCID: ${correspondingAuthor.orcid || '0000-0002-1825-0097'} | `, size: 19 }),
              new TextRun({ text: `Address: ${correspondingAuthor.address || 'Department of Clinical Pharmacology, Institute for Advanced Quantitative Sciences'}`, size: 19 }),
            ],
            spacing: { after: 200 },
          })
        );
      }

      // Metadata Banner
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `Research Category: ${researchCategory}  •  Study Design: ${studyDesign}\n`, size: 18, color: '666666' }),
            new TextRun({ text: `Template: ${template}  •  Citation Style: ${citationStyle}\n`, size: 18, color: '666666' }),
            new TextRun({ text: `Execution: Deterministic Local Compute on localhost (Project UUID: ${projectId})`, size: 18, italics: true, color: '277950' }),
          ],
          spacing: { after: 300 },
        })
      );
    }

    // ================= 2. ABSTRACT =================
    if (isEnabled('abstract')) {
      children.push(
        createHeading1('EXECUTIVE ABSTRACT'),
        new Paragraph({
          children: [
            new TextRun({
              text: abstract || 'No abstract provided.',
              size: 22,
              font: 'Calibri',
            }),
          ],
          spacing: { after: 240, line: 360 },
        })
      );
    }

    // ================= 3. KEYWORDS =================
    if (isEnabled('keywords') && keywords && keywords.length > 0) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Keywords & MeSH Terms: ', bold: true, size: 20 }),
            new TextRun({ text: keywords.join('; '), italics: true, size: 20 }),
          ],
          spacing: { after: 240 },
        })
      );
    }

    // ================= 4. INTRODUCTION =================
    if (isEnabled('introduction')) {
      children.push(createHeading1('1. INTRODUCTION & BACKGROUND'), ...createParagraphs(introduction));
    }

    // ================= 5. LITERATURE REVIEW =================
    if (isEnabled('literatureReview')) {
      children.push(createHeading1('2. LITERATURE REVIEW & PRIOR ART'), ...createParagraphs(literatureReview));
    }

    // ================= 6. RESEARCH GAP =================
    if (isEnabled('researchGap')) {
      children.push(createHeading1('3. RESEARCH GAP & PROBLEM STATEMENT'), ...createParagraphs(researchGap));
    }

    // ================= 7. OBJECTIVES =================
    if (isEnabled('objectives')) {
      children.push(createHeading1('4. RESEARCH OBJECTIVES'), ...createParagraphs(objectives));
    }

    // ================= 8. HYPOTHESES =================
    if (isEnabled('hypotheses')) {
      children.push(createHeading1('5. RESEARCH QUESTIONS & HYPOTHESES (H₀, H₁)'), ...createParagraphs(hypotheses));
    }

    // ================= 9. MATERIALS & METHODS =================
    if (isEnabled('materialsMethods')) {
      children.push(createHeading1('6. MATERIALS & EXPERIMENTAL METHODS'), ...createParagraphs(materialsMethods));
    }

    // ================= 10. STUDY DESIGN =================
    if (isEnabled('studyDesign')) {
      children.push(createHeading1('7. STUDY DESIGN & ETHICAL COMPLIANCE'), ...createParagraphs(studyDesignText));
    }

    // ================= 11. DATASET DESCRIPTION =================
    if (isEnabled('datasetDescription')) {
      children.push(createHeading1('8. DATASET DESCRIPTION & PROVENANCE'), ...createParagraphs(datasetDescription));
      if (datasetsTable && datasetsTable.length > 0) {
        children.push(
          new Paragraph({
            text: 'Table 0. Dataset Ingestion, Completeness & Quality Audit',
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 140, after: 80 },
          }),
          createTable(
            ['Dataset Name', 'Rows (N)', 'Columns (p)', 'Missing Rate', 'Outliers', 'Quality Score'],
            datasetsTable.map((d: any) => [d.name, d.rows, d.cols, d.missing, d.outliers, d.score])
          ),
          new Paragraph({ text: '', spacing: { after: 200 } })
        );
      }
    }

    // ================= 12. PARTICIPANT CHARACTERISTICS (TABLE 1) =================
    if (isEnabled('sampleCharacteristics') && sampleCharacteristicsTable && sampleCharacteristicsTable.length > 0) {
      children.push(
        createHeading1('9. PARTICIPANT OR SAMPLE CHARACTERISTICS'),
        new Paragraph({
          text: 'Table 1. Baseline Demographic and Clinical Characteristics of Study Cohorts',
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 100, after: 80 },
        }),
        createTable(
          ['Variable', 'Type', 'Summary Metric', 'Dispersion / IQR', 'Range / Top Modalities', 'Missing n (%)'],
          sampleCharacteristicsTable.map((row: any) => [
            row.variable,
            row.type,
            row.summary,
            row.dispersion,
            row.rangeOrCategories,
            row.missing,
          ])
        ),
        new Paragraph({
          children: [
            new TextRun({
              text: 'Note: Numerical values are presented as Mean ± SD or Median [IQR]. Categorical distributions are presented as n (%). Missingness calculated against total ingested records.',
              size: 18,
              italics: true,
              color: '555555',
            }),
          ],
          spacing: { before: 60, after: 240 },
        })
      );
    }

    // ================= 13. VARIABLE DICTIONARY (TABLE 2) =================
    if (isEnabled('variableDictionary') && variableDictionaryTable && variableDictionaryTable.length > 0) {
      children.push(
        createHeading1('10. VARIABLE DICTIONARY'),
        new Paragraph({
          text: 'Table 2. Formal Research Variable Specification and Operational Definitions',
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 100, after: 80 },
        }),
        createTable(
          ['Variable Name', 'Type', 'Operational Role', 'Missing', 'Cardinality', 'Domain / Range', 'Description'],
          variableDictionaryTable.map((row: any) => [
            row.name,
            row.type,
            row.role,
            row.missingRate,
            row.cardinality,
            row.domainOrRange,
            row.description,
          ])
        ),
        new Paragraph({ text: '', spacing: { after: 240 } })
      );
    }

    // ================= 14. STATISTICAL ANALYSIS =================
    if (isEnabled('statisticalAnalysis')) {
      children.push(createHeading1('11. STATISTICAL ANALYSIS & HYPOTHESIS TESTING'));
      if (statisticalAnalysis && statisticalAnalysis.length > 0) {
        statisticalAnalysis.forEach((analysis: any, idx: number) => {
          children.push(
            createHeading2(`Analysis 11.${idx + 1}: ${analysis.title}`),
            new Paragraph({
              children: [
                new TextRun({ text: `Test Type: ${analysis.type.replace(/_/g, ' ').toUpperCase()}`, bold: true, size: 20 }),
              ],
              spacing: { after: 80 },
            })
          );

          if (analysis.apaString) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: `APA Statement: "${analysis.apaString}"`, italics: true, bold: true, size: 20 }),
                ],
                spacing: { after: 100 },
              })
            );
          }

          if (analysis.interpretation) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: 'Interpretation: ', bold: true, size: 20 }),
                  new TextRun({ text: analysis.interpretation, size: 20 }),
                ],
                spacing: { after: 120 },
              })
            );
          }

          if (analysis.statsGrid && analysis.statsGrid.length > 0) {
            children.push(
              createTable(
                ['Parameter', 'Computed Value'],
                analysis.statsGrid.map((g: any) => [g.label, g.value])
              ),
              new Paragraph({ text: '', spacing: { after: 160 } })
            );
          }
        });
      } else {
        children.push(...createParagraphs('No statistical analyses selected for this report.'));
      }
    }

    // ================= 15. RESULTS & FIGURES =================
    if (isEnabled('figures')) {
      children.push(createHeading1('12. SCIENTIFIC VISUALIZATION & FIGURE GALLERY'), ...createParagraphs(results));
      if (figures && figures.length > 0) {
        figures.forEach((fig: any, idx: number) => {
          children.push(
            createHeading2(`Figure ${idx + 1}. ${fig.title}`),
            new Paragraph({
              children: [
                new TextRun({ text: `Topology: ${fig.chartType.replace(/_/g, ' ').toUpperCase()}  •  Journal Preset: ${fig.preset.toUpperCase()}\n`, italics: true, size: 19 }),
                new TextRun({ text: `Caption: ${fig.caption || 'Rendered via ResearchMate vector engine.'}`, size: 20 }),
              ],
              spacing: { after: 180 },
            })
          );
        });
      }
    }

    // ================= 16. MACHINE LEARNING DIAGNOSTICS =================
    if (isEnabled('mlDiagnostics')) {
      children.push(createHeading1('13. MACHINE LEARNING GENERALIZATION & DIAGNOSTICS'));
      if (mlModels && mlModels.length > 0) {
        mlModels.forEach((m: any, idx: number) => {
          children.push(
            createHeading2(`Model 13.${idx + 1}: ${m.name}`),
            new Paragraph({
              children: [
                new TextRun({ text: `Algorithm: ${m.algorithm.toUpperCase()}  •  Task: ${m.taskType.toUpperCase()}  •  Target: ${m.target || 'Outcome'}\n`, bold: true, size: 20 }),
              ],
              spacing: { after: 80 },
            })
          );

          const metricPairs: [string, any][] = Object.entries(m.metrics || {}).filter(([k]) => k !== 'confusionMatrix' && k !== 'rocCurve');
          if (metricPairs.length > 0) {
            children.push(
              createTable(
                ['Metric', 'Holdout Test Value'],
                metricPairs.map(([k, v]) => [
                  k.toUpperCase(),
                  typeof v === 'number' ? (v > 1 ? v.toFixed(3) : (v * 100).toFixed(1) + '%') : String(v),
                ])
              ),
              new Paragraph({ text: '', spacing: { after: 120 } })
            );
          }

          if (m.topFeatures && m.topFeatures.length > 0) {
            children.push(
              new Paragraph({ text: 'Top Feature Importance Weights:', heading: HeadingLevel.HEADING_3 }),
              createTable(
                ['Feature Name', 'Relative Importance'],
                m.topFeatures.map((f: any) => [f.feature, f.importance])
              ),
              new Paragraph({ text: '', spacing: { after: 180 } })
            );
          }
        });
      } else {
        children.push(...createParagraphs('No machine learning models selected.'));
      }
    }

    // ================= 17. DISCUSSION =================
    if (isEnabled('discussion')) {
      children.push(createHeading1('14. DISCUSSION & THEORETICAL IMPLICATIONS'), ...createParagraphs(discussion));
    }

    // ================= 18. LIMITATIONS =================
    if (isEnabled('limitations')) {
      children.push(createHeading1('15. LIMITATIONS & METHODOLOGICAL CONSTRAINTS'), ...createParagraphs(limitations));
    }

    // ================= 19. CONCLUSION =================
    if (isEnabled('conclusion')) {
      children.push(createHeading1('16. CONCLUSION & TRANSLATIONAL OUTLOOK'), ...createParagraphs(conclusion));
    }

    // ================= 20. REFERENCES =================
    if (isEnabled('references')) {
      children.push(createHeading1('REFERENCES'));
      if (references && references.length > 0) {
        references.forEach((refStr: string) => {
          children.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: refStr,
                  size: 20,
                  font: 'Calibri',
                }),
              ],
              spacing: { after: 100, line: 300 },
            })
          );
        });
      } else {
        children.push(...createParagraphs('No references listed.'));
      }
    }

    // ================= 21. APPENDICES =================
    if (isEnabled('appendices')) {
      children.push(
        createHeading1('APPENDICES (COMPUTATIONAL SYSTEM & REPRODUCIBILITY)'),
        createTable(
          ['Parameter', 'Specification'],
          [
            ['Execution Environment', 'Local Node.js Runtime'],
            ['Embedded Database', 'SQLite with WAL journaling'],
            ['Arithmetic Precision', 'IEEE-754 64-bit Floating Point'],
            ['Deterministic Seed', '42'],
            ['Storage Root', './data/datasets and ./data/figures'],
          ]
        ),
        new Paragraph({ text: '', spacing: { after: 200 } })
      );
    }

    // ================= 22. REPRODUCIBILITY STATEMENT =================
    if (isEnabled('reproducibility')) {
      children.push(
        createHeading1('REPRODUCIBILITY STATEMENT'),
        ...createParagraphs(
          'All dataset transformations, statistical hypothesis computations, publication figures, and machine-learning models in this report were generated natively on localhost using ResearchMate. Zero research data was transmitted across public networks or external APIs.'
        )
      );
    }

    // ================= 23. ETHICS & DECLARATIONS =================
    if (isEnabled('ethics')) {
      children.push(
        createHeading1('ETHICS & ADMINISTRATIVE DECLARATIONS'),
        ...createParagraphs(
          'Competing Interests: The authors declare that no financial or commercial conflicts of interest exist.\n\nData Availability: All analyzed datasets and model artifacts are stored within the embedded SQLite database on local storage.'
        )
      );
    }

    const doc = new Document({
      sections: [
        {
          properties: {},
          children,
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_Manuscript.docx"`,
      },
    });
  } catch (error: any) {
    console.error('Error generating DOCX:', error);
    return NextResponse.json({ error: error.message || 'DOCX generation failed' }, { status: 500 });
  }
}
