import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import {
  getOpenAIConfig,
  queryOpenAI,
  checkOllamaStatus,
  queryLocalOllama,
  generateOfflineScientificInsight,
  AIInferenceContext,
  AIChatMessage,
} from '@/lib/scientific-inference';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      prompt,
      context = {} as AIInferenceContext,
      history = [] as AIChatMessage[],
      forceOffline = false,
      preferredProvider,
      model,
    } = body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Research query prompt is required' }, { status: 400 });
    }

    const { hasKey, model: defaultOpenAiModel } = getOpenAIConfig();
    const openAiModel = model || defaultOpenAiModel;

    // 1. Primary Route: Official OpenAI API (if configured and not forced offline)
    if (!forceOffline && preferredProvider !== 'ollama' && hasKey) {
      try {
        const result = await queryOpenAI(prompt, context, history);
        return NextResponse.json({
          response: result.text,
          provider: 'openai',
          model: result.model,
          tokensUsed: result.tokensUsed,
        });
      } catch (err: any) {
        console.warn('OpenAI query failed:', err.message);

        // Check if authentication error (e.g. invalid key 401)
        const isAuthError =
          err.status === 401 ||
          err.code === 'invalid_api_key' ||
          err.message?.includes('Incorrect API key') ||
          err.message?.includes('401');

        const isQuotaError =
          err.status === 429 ||
          err.code === 'insufficient_quota' ||
          err.code === 'credit_balance_exhausted' ||
          err.message?.includes('credits remaining') ||
          err.message?.includes('credit_balance_exhausted') ||
          err.message?.includes('quota');

        // Fallback to intelligent local scientific reasoning
        const offlineAnswer = generateOfflineScientificInsight(prompt, context);

        let notice = '';
        if (isQuotaError) {
          notice = `> ⚠️ **OpenAI Account Notice:** Your OpenAI API key is authenticated and valid, but your OpenAI account has zero remaining credit balance (\`credit_balance_exhausted\`).\n> *To enable cloud generation with this key, add billing credits at [platform.openai.com/settings/organization/billing](https://platform.openai.com/settings/organization/billing/).*\n> In the meantime, ResearchMate's **Local Scientific Intelligence Engine** has automatically synthesized the complete analysis below directly from your active project records.\n\n---\n\n`;
        } else if (isAuthError) {
          notice = `> ⚠️ **OpenAI Authentication Notice:** The provided API key was rejected by OpenAI (\`401 invalid_api_key\`).\n> *Please configure a valid key starting with \`sk-...\` or \`sk-proj-...\` in your \`.env\` file or Settings.* The response below was synthesized directly from your active project records by ResearchMate's Local Scientific Engine.\n\n---\n\n`;
        } else {
          notice = `> ⚠️ **OpenAI Connection Notice:** External AI call could not be completed (${err.message}).\n> The response below was synthesized directly from your active project records by ResearchMate's Local Scientific Engine.\n\n---\n\n`;
        }

        return NextResponse.json({
          response: notice + offlineAnswer,
          provider: 'offline_scientific_engine',
          model: 'local_scientific_engine',
          errorDetail: err.message,
        });
      }
    }

    // 2. Secondary Route: Local Ollama (if online and requested or OpenAI key is missing)
    if (!forceOffline) {
      let endpoint = 'http://localhost:11434';
      let defaultModel = 'llama3';

      try {
        const settings = await prisma.systemSettings.findUnique({
          where: { id: 'system_settings' },
        });
        if (settings?.ollamaEndpoint) endpoint = settings.ollamaEndpoint;
        if (settings?.ollamaModel) defaultModel = settings.ollamaModel;
      } catch {}

      const isLocalOllamaUrl = endpoint.includes('localhost') || endpoint.includes('127.0.0.1');
      const ollamaStatus =
        process.env.VERCEL === '1' && isLocalOllamaUrl
          ? { online: false, models: [], error: 'Local Ollama unavailable in serverless runtime' }
          : await checkOllamaStatus(endpoint);
      if (ollamaStatus.online) {
        try {
          const chosenModel = model || defaultModel;
          const systemPrompt = `You are ResearchMate AI, an expert computational scientist, statistician, and academic peer reviewer for ${context.targetJournal || 'top journals'}.
You are advising on project "${context.projectName || 'Research'}" in the field of ${context.fieldOfStudy || 'Science'}.
Provide rigorous, publication-grade insights formatted with markdown, structured tables, and LaTeX math.`;

          const contextualPrompt = `Dataset: ${context.datasetName || 'Primary'} (${context.rowCount || 0} rows, ${context.columnCount || 0} cols).
Variables: ${context.columns?.map((c: any) => c.name).join(', ') || 'N/A'}.
${context.activeAnalysis ? `Statistical Test: ${context.activeAnalysis.testName} (${context.activeAnalysis.apaString})` : ''}
${context.activeMLModel ? `ML Model: ${context.activeMLModel.algorithm} (${JSON.stringify(context.activeMLModel.metrics)})` : ''}

User Query:
${prompt}`;

          const responseText = await queryLocalOllama(endpoint, chosenModel, contextualPrompt, systemPrompt);
          return NextResponse.json({
            response: responseText,
            provider: 'local_ollama',
            model: chosenModel,
          });
        } catch (err: any) {
          console.warn('Ollama query failed, falling back to local heuristic engine:', err.message);
        }
      }
    }

    // 3. Fallback Route: Built-in Dataset-Aware Offline Scientific Engine
    const offlineResponse = generateOfflineScientificInsight(prompt, context);

    let prefixNotice = '';
    if (!hasKey) {
      prefixNotice = `> ℹ️ **Notice:** No OpenAI API key configured. Set \`OPENAI_API_KEY\` in your \`.env\` file or Settings to enable cloud LLMs. The response below was generated from active dataset records by ResearchMate's Local Scientific Engine.\n\n---\n\n`;
    }

    return NextResponse.json({
      response: prefixNotice + offlineResponse,
      provider: 'offline_scientific_engine',
      model: 'local_scientific_engine',
    });
  } catch (error: any) {
    console.error('AI chat endpoint error:', error);
    return NextResponse.json({ error: error.message || 'Internal AI query error' }, { status: 500 });
  }
}
