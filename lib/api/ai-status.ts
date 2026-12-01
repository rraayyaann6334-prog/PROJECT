import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { checkOllamaStatus, extractAIConfigOverrides, getOpenAIConfig } from '@/lib/scientific-inference';

export async function GET(req: NextRequest) {
  try {
    const overrides = extractAIConfigOverrides(req.headers);
    const aiConfig = getOpenAIConfig(overrides);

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
    if (aiConfig.hasKey) {
      primaryProvider = aiConfig.provider;
    } else if (ollamaStatus.online) {
      primaryProvider = 'local_ollama';
    }

    return NextResponse.json({
      primaryProvider,
      active: {
        provider: aiConfig.provider,
        configured: aiConfig.hasKey,
        maskedKey: aiConfig.maskedKey,
        model: aiConfig.model,
        webSearchSupported: true,
        reasoningEffort: 'medium',
      },
      groq: {
        configured: aiConfig.groq.configured,
        maskedKey: aiConfig.groq.maskedKey,
        model: aiConfig.groq.model,
        webSearchSupported: true,
        availableModels: [
          'openai/gpt-oss-120b',
          'openai/gpt-oss-20b',
          'llama-3.3-70b-versatile',
          'llama-3.1-8b-instant',
        ],
      },
      openai: {
        configured: aiConfig.provider === 'groq' ? aiConfig.groq.configured : aiConfig.openai.configured,
        maskedKey: aiConfig.provider === 'groq' ? aiConfig.groq.maskedKey : aiConfig.openai.maskedKey,
        model: aiConfig.model,
        responsesApi: true,
        webSearchSupported: true,
        reasoningEffort: 'medium',
      },
      ollama: {
        online: ollamaStatus.online,
        endpoint: ollamaEndpoint,
        models: ollamaStatus.models.map((m) => m.name),
        defaultModel: defaultOllamaModel,
      },
      offlineEngine: {
        ready: true,
        features: [
          'Hybrid Document Search (PDF/DOCX/XLSX/CSV)',
          'Deterministic Statistical Engine',
          'ML Evaluation & Confusion Matrices',
          'Persistent Conversation Memory',
        ],
      },
    });
  } catch (error: any) {
    return NextResponse.json({
      primaryProvider: 'offline_scientific_engine',
      error: error.message,
    });
  }
}
