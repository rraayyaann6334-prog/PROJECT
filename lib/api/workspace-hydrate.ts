import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import prisma from '@/lib/db';
import { saveDatasetFile } from '@/lib/local-storage';

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      select: { id: true, updatedAt: true },
    });
    return NextResponse.json({
      runtime: process.env.VERCEL === '1' ? 'vercel-serverless' : 'local',
      projectIds: projects.map((p) => p.id),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectBundles = Array.isArray(body?.projects)
      ? body.projects
      : body?.project
      ? [body.project]
      : [];

    let hydratedCount = 0;

    for (const bundle of projectBundles) {
      if (!bundle || !bundle.id) continue;

      await prisma.project.upsert({
        where: { id: bundle.id },
        update: {
          title: bundle.title || 'Research Project',
          description: bundle.description ?? '',
          fieldOfStudy: bundle.fieldOfStudy || 'General Science',
          targetJournal: bundle.targetJournal || 'Nature',
          tags: typeof bundle.tags === 'string' ? bundle.tags : JSON.stringify(bundle.tags || []),
          ...(typeof bundle.showAuthorEmail === 'boolean'
            ? { showAuthorEmail: bundle.showAuthorEmail }
            : {}),
        },
        create: {
          id: bundle.id,
          title: bundle.title || 'Research Project',
          description: bundle.description ?? '',
          fieldOfStudy: bundle.fieldOfStudy || 'General Science',
          targetJournal: bundle.targetJournal || 'Nature',
          tags: typeof bundle.tags === 'string' ? bundle.tags : JSON.stringify(bundle.tags || []),
          showAuthorEmail: typeof bundle.showAuthorEmail === 'boolean' ? bundle.showAuthorEmail : true,
          createdAt: bundle.createdAt ? new Date(bundle.createdAt) : undefined,
        },
      });

      if (Array.isArray(bundle.authors)) {
        await prisma.projectAuthor.deleteMany({ where: { projectId: bundle.id } });
        for (let idx = 0; idx < bundle.authors.length; idx++) {
          const a = bundle.authors[idx];
          if (!a || !a.fullName || !a.department) continue;
          await prisma.projectAuthor.create({
            data: {
              id: a.id || undefined,
              projectId: bundle.id,
              fullName: a.fullName,
              department: a.department,
              institution: a.institution || '',
              academicDegree: a.academicDegree || '',
              designation: a.designation || '',
              email: a.email || '',
              affiliation: a.affiliation || '',
              country: a.country || '',
              isCorresponding: Boolean(a.isCorresponding),
              sortOrder: typeof a.sortOrder === 'number' ? a.sortOrder : idx,
            },
          });
        }
      }

      if (Array.isArray(bundle.datasets)) {
        for (const d of bundle.datasets) {
          if (!d || !d.id) continue;
          let filePath = d.filePath || '';
          let fileSizeBytes = Number(d.fileSizeBytes) || 0;

          if (Array.isArray(d.rows) && d.rows.length > 0) {
            filePath = saveDatasetFile(d.id, d.rows);
            try {
              fileSizeBytes = fs.statSync(/*turbopackIgnore: true*/ filePath).size;
            } catch {}
          }

          await prisma.dataset.upsert({
            where: { id: d.id },
            update: {
              name: d.name || 'Dataset',
              originalFilename: d.originalFilename || 'dataset.csv',
              fileType: d.fileType || 'csv',
              filePath,
              rowCount: Number(d.rowCount) || (Array.isArray(d.rows) ? d.rows.length : 0),
              columnCount: Number(d.columnCount) || 0,
              fileSizeBytes,
              columnsMetadata:
                typeof d.columnsMetadata === 'string'
                  ? d.columnsMetadata
                  : JSON.stringify(d.columnsMetadata || []),
              dataQualityReport:
                typeof d.dataQualityReport === 'string'
                  ? d.dataQualityReport
                  : JSON.stringify(d.dataQualityReport || {}),
              isCleaned: Boolean(d.isCleaned),
              parentDatasetId: d.parentDatasetId || null,
              cleaningSteps:
                typeof d.cleaningSteps === 'string'
                  ? d.cleaningSteps
                  : JSON.stringify(d.cleaningSteps || []),
            },
            create: {
              id: d.id,
              projectId: bundle.id,
              name: d.name || 'Dataset',
              originalFilename: d.originalFilename || 'dataset.csv',
              fileType: d.fileType || 'csv',
              filePath,
              rowCount: Number(d.rowCount) || (Array.isArray(d.rows) ? d.rows.length : 0),
              columnCount: Number(d.columnCount) || 0,
              fileSizeBytes,
              columnsMetadata:
                typeof d.columnsMetadata === 'string'
                  ? d.columnsMetadata
                  : JSON.stringify(d.columnsMetadata || []),
              dataQualityReport:
                typeof d.dataQualityReport === 'string'
                  ? d.dataQualityReport
                  : JSON.stringify(d.dataQualityReport || {}),
              isCleaned: Boolean(d.isCleaned),
              parentDatasetId: d.parentDatasetId || null,
              cleaningSteps:
                typeof d.cleaningSteps === 'string'
                  ? d.cleaningSteps
                  : JSON.stringify(d.cleaningSteps || []),
              createdAt: d.createdAt ? new Date(d.createdAt) : undefined,
            },
          });
        }
      }

      if (Array.isArray(bundle.analyses)) {
        for (const a of bundle.analyses) {
          if (!a || !a.id) continue;
          const datasetExists = a.datasetId
            ? await prisma.dataset.findUnique({ where: { id: a.datasetId }, select: { id: true } })
            : null;
          await prisma.statisticalAnalysis.upsert({
            where: { id: a.id },
            update: {
              title: a.title || 'Statistical Analysis',
              analysisType: a.analysisType || 'descriptive',
              selectedColumns:
                typeof a.selectedColumns === 'string'
                  ? a.selectedColumns
                  : JSON.stringify(a.selectedColumns || []),
              groupColumn: a.groupColumn || null,
              parameters:
                typeof a.parameters === 'string' ? a.parameters : JSON.stringify(a.parameters || {}),
              results: typeof a.results === 'string' ? a.results : JSON.stringify(a.results || {}),
              interpretation: a.interpretation ?? null,
            },
            create: {
              id: a.id,
              projectId: bundle.id,
              datasetId: datasetExists ? a.datasetId : null,
              title: a.title || 'Statistical Analysis',
              analysisType: a.analysisType || 'descriptive',
              selectedColumns:
                typeof a.selectedColumns === 'string'
                  ? a.selectedColumns
                  : JSON.stringify(a.selectedColumns || []),
              groupColumn: a.groupColumn || null,
              parameters:
                typeof a.parameters === 'string' ? a.parameters : JSON.stringify(a.parameters || {}),
              results: typeof a.results === 'string' ? a.results : JSON.stringify(a.results || {}),
              interpretation: a.interpretation ?? null,
              createdAt: a.createdAt ? new Date(a.createdAt) : undefined,
            },
          });
        }
      }

      if (Array.isArray(bundle.figures)) {
        for (const f of bundle.figures) {
          if (!f || !f.id) continue;
          const datasetExists = f.datasetId
            ? await prisma.dataset.findUnique({ where: { id: f.datasetId }, select: { id: true } })
            : null;
          await prisma.scientificFigure.upsert({
            where: { id: f.id },
            update: {
              title: f.title || 'Figure',
              chartType: f.chartType || 'box_jitter',
              journalPreset: f.journalPreset || 'nature',
              colorPalette: f.colorPalette || 'grayscale',
              columnMappings:
                typeof f.columnMappings === 'string'
                  ? f.columnMappings
                  : JSON.stringify(f.columnMappings || {}),
              figureConfig:
                typeof f.figureConfig === 'string'
                  ? f.figureConfig
                  : JSON.stringify(f.figureConfig || {}),
              svgContent: f.svgContent ?? null,
            },
            create: {
              id: f.id,
              projectId: bundle.id,
              datasetId: datasetExists ? f.datasetId : null,
              title: f.title || 'Figure',
              chartType: f.chartType || 'box_jitter',
              journalPreset: f.journalPreset || 'nature',
              colorPalette: f.colorPalette || 'grayscale',
              columnMappings:
                typeof f.columnMappings === 'string'
                  ? f.columnMappings
                  : JSON.stringify(f.columnMappings || {}),
              figureConfig:
                typeof f.figureConfig === 'string'
                  ? f.figureConfig
                  : JSON.stringify(f.figureConfig || {}),
              svgContent: f.svgContent ?? null,
              createdAt: f.createdAt ? new Date(f.createdAt) : undefined,
            },
          });
        }
      }

      if (Array.isArray(bundle.mlModels)) {
        for (const m of bundle.mlModels) {
          if (!m || !m.id || !m.datasetId) continue;
          const datasetExists = await prisma.dataset.findUnique({
            where: { id: m.datasetId },
            select: { id: true },
          });
          if (!datasetExists) continue;
          await prisma.mlModel.upsert({
            where: { id: m.id },
            update: {
              name: m.name || 'ML Model',
              taskType: m.taskType || 'classification',
              algorithm: m.algorithm || 'logistic_regression',
              features:
                typeof m.features === 'string' ? m.features : JSON.stringify(m.features || []),
              targetColumn: m.targetColumn ?? null,
              hyperparameters:
                typeof m.hyperparameters === 'string'
                  ? m.hyperparameters
                  : JSON.stringify(m.hyperparameters || {}),
              metrics: typeof m.metrics === 'string' ? m.metrics : JSON.stringify(m.metrics || {}),
              featureImportance:
                typeof m.featureImportance === 'string'
                  ? m.featureImportance
                  : JSON.stringify(m.featureImportance || []),
              modelArtifact: m.modelArtifact ?? null,
            },
            create: {
              id: m.id,
              projectId: bundle.id,
              datasetId: m.datasetId,
              name: m.name || 'ML Model',
              taskType: m.taskType || 'classification',
              algorithm: m.algorithm || 'logistic_regression',
              features:
                typeof m.features === 'string' ? m.features : JSON.stringify(m.features || []),
              targetColumn: m.targetColumn ?? null,
              hyperparameters:
                typeof m.hyperparameters === 'string'
                  ? m.hyperparameters
                  : JSON.stringify(m.hyperparameters || {}),
              metrics: typeof m.metrics === 'string' ? m.metrics : JSON.stringify(m.metrics || {}),
              featureImportance:
                typeof m.featureImportance === 'string'
                  ? m.featureImportance
                  : JSON.stringify(m.featureImportance || []),
              modelArtifact: m.modelArtifact ?? null,
              createdAt: m.createdAt ? new Date(m.createdAt) : undefined,
            },
          });
        }
      }

      if (Array.isArray(bundle.reports)) {
        for (const r of bundle.reports) {
          if (!r || !r.id) continue;
          await prisma.researchReport.upsert({
            where: { id: r.id },
            update: {
              title: r.title || 'Research Report',
              authors: r.authors || '',
              affiliation: r.affiliation || '',
              authorsJson:
                typeof r.authorsJson === 'string' ? r.authorsJson : JSON.stringify(r.authorsJson || []),
              abstract: r.abstract ?? '',
              sections:
                typeof r.sections === 'string' ? r.sections : JSON.stringify(r.sections || []),
              targetJournal: r.targetJournal || 'Nature',
            },
            create: {
              id: r.id,
              projectId: bundle.id,
              title: r.title || 'Research Report',
              authors: r.authors || '',
              affiliation: r.affiliation || '',
              authorsJson:
                typeof r.authorsJson === 'string' ? r.authorsJson : JSON.stringify(r.authorsJson || []),
              abstract: r.abstract ?? '',
              sections:
                typeof r.sections === 'string' ? r.sections : JSON.stringify(r.sections || []),
              targetJournal: r.targetJournal || 'Nature',
              createdAt: r.createdAt ? new Date(r.createdAt) : undefined,
            },
          });
        }
      }

      hydratedCount++;
    }

    return NextResponse.json({ success: true, hydratedCount });
  } catch (error: any) {
    console.error('Workspace hydrate error:', error);
    return NextResponse.json({ error: error.message || 'Hydration failed' }, { status: 500 });
  }
}
