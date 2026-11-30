import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { checkOllamaStatus, getOpenAIConfig } from '@/lib/scientific-inference';

export async function GET(req: NextRequest) {
  try {
    const openAiConfig = getOpenAIConfig();

    let ollamaEndpoint = 'http://localhost:11434';
    let defaultOllamaModel = 'llama3';

    try {
      const settings = await prisma.systemSettings.findUnique({
        where: { id: 'system_settings' },
      });
      if (settings?.ollamaEndpoint) ollamaEndpoint = settings.ollamaEndpoint;
      if (settings?.ollamaModel) defaultOllamaModel = settings.ollamaModel;
    } catch {}

    const isLocalOllamaUrl = ollamaEndpoint.includes('localhost') || ollamaEndpoint.includes('127.0.0.1');
    const ollamaStatus =
      process.env.VERCEL === '1' && isLocalOllamaUrl
        ? { online: false, models: [], error: 'Local Ollama unavailable in serverless runtime' }
        : await checkOllamaStatus(ollamaEndpoint);

    // Determine current primary AI provider
    let primaryProvider = 'offline_scientific_engine';
    if (openAiConfig.hasKey) {
      primaryProvider = 'openai';
    } else if (ollamaStatus.online) {
      primaryProvider = 'local_ollama';
    }

    return NextResponse.json({
      primaryProvider,
      openai: {
        configured: openAiConfig.hasKey,
        maskedKey: openAiConfig.maskedKey,
        model: openAiConfig.model,
      },
      ollama: {
        online: ollamaStatus.online,
        endpoint: ollamaEndpoint,
        models: ollamaStatus.models.map((m) => m.name),
        defaultModel: defaultOllamaModel,
      },
      offlineEngine: {
        ready: true,
        features: ['Dataset Exploration', 'Hypothesis Generation', 'Statistical APA Interpretation', 'ML Benchmarking', 'LaTeX Synthesis'],
      },
    });
  } catch (error: any) {
    return NextResponse.json({
      primaryProvider: 'offline_scientific_engine',
      error: error.message,
    });
  }
}
