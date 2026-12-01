import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/db';
import { getOpenAIConfig } from '@/lib/scientific-inference';

function upsertEnvVar(envContent: string, key: string, value: string): string {
  const re = new RegExp(`^${key}=.*$`, 'gm');
  const line = `${key}="${value}"`;
  if (re.test(envContent)) {
    return envContent.replace(re, line);
  }
  return `${envContent.trim()}\n${line}`;
}

export async function GET(req: NextRequest) {
  try {
    let settings = await prisma.systemSettings.findUnique({
      where: { id: 'system_settings' },
    });

    if (!settings) {
      settings = await prisma.systemSettings.create({
        data: {
          id: 'system_settings',
          ollamaEndpoint: 'http://localhost:11434',
          ollamaModel: 'llama3',
          journalPreset: 'nature',
          defaultDpi: 300,
          localPinProtected: false,
          autoSaveIntervalSec: 30,
        },
      });
    }

    const aiConfig = getOpenAIConfig();

    return NextResponse.json({
      ...settings,
      pinHash: settings.pinHash ? '******' : null,
      aiProvider: aiConfig.provider,
      groq: aiConfig.groq,
      openai: aiConfig.openai,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      ollamaEndpoint,
      ollamaModel,
      journalPreset,
      defaultDpi,
      localPinProtected,
      pinCode,
      autoSaveIntervalSec,
      aiProvider,
      groqApiKey,
      groqModel,
      openaiApiKey,
      openaiModel,
    } = body;

    if (
      aiProvider !== undefined ||
      groqApiKey !== undefined ||
      groqModel !== undefined ||
      openaiApiKey !== undefined ||
      openaiModel !== undefined
    ) {
      try {
        const envPath = path.join(process.cwd(), '.env');
        let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';

        if (aiProvider !== undefined) {
          const val = String(aiProvider).trim().toLowerCase();
          process.env.AI_PROVIDER = val;
          envContent = upsertEnvVar(envContent, 'AI_PROVIDER', val);
        }

        if (groqApiKey !== undefined) {
          const val = String(groqApiKey).trim();
          process.env.GROQ_API_KEY = val;
          envContent = upsertEnvVar(envContent, 'GROQ_API_KEY', val);
        }

        if (groqModel !== undefined) {
          const val = String(groqModel).trim();
          process.env.GROQ_MODEL = val;
          envContent = upsertEnvVar(envContent, 'GROQ_MODEL', val);
        }

        if (openaiApiKey !== undefined) {
          const val = String(openaiApiKey).trim();
          process.env.OPENAI_API_KEY = val;
          envContent = upsertEnvVar(envContent, 'OPENAI_API_KEY', val);
        }

        if (openaiModel !== undefined) {
          const val = String(openaiModel).trim();
          process.env.OPENAI_MODEL = val;
          envContent = upsertEnvVar(envContent, 'OPENAI_MODEL', val);
        }

        fs.writeFileSync(envPath, envContent.trim() + '\n', 'utf-8');
      } catch (e) {
        console.warn('Failed to persist .env:', e);
      }
    }

    let pinHash = undefined;
    if (pinCode) {
      pinHash = Buffer.from(pinCode).toString('base64');
    } else if (localPinProtected === false) {
      pinHash = null;
    }

    const updated = await prisma.systemSettings.upsert({
      where: { id: 'system_settings' },
      update: {
        ollamaEndpoint: ollamaEndpoint ?? undefined,
        ollamaModel: ollamaModel ?? undefined,
        journalPreset: journalPreset ?? undefined,
        defaultDpi: defaultDpi !== undefined ? Number(defaultDpi) : undefined,
        localPinProtected: localPinProtected ?? undefined,
        pinHash,
        autoSaveIntervalSec: autoSaveIntervalSec !== undefined ? Number(autoSaveIntervalSec) : undefined,
      },
      create: {
        id: 'system_settings',
        ollamaEndpoint: ollamaEndpoint || 'http://localhost:11434',
        ollamaModel: ollamaModel || 'llama3',
        journalPreset: journalPreset || 'nature',
        defaultDpi: defaultDpi ? Number(defaultDpi) : 300,
        localPinProtected: !!localPinProtected,
        pinHash,
        autoSaveIntervalSec: autoSaveIntervalSec ? Number(autoSaveIntervalSec) : 30,
      },
    });

    const aiConfig = getOpenAIConfig();

    return NextResponse.json({
      ...updated,
      pinHash: updated.pinHash ? '******' : null,
      aiProvider: aiConfig.provider,
      groq: aiConfig.groq,
      openai: aiConfig.openai,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
