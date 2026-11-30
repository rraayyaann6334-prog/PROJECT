import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/db';
import { getOpenAIConfig } from '@/lib/scientific-inference';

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

    const openAiConfig = getOpenAIConfig();

    return NextResponse.json({
      ...settings,
      pinHash: settings.pinHash ? '******' : null,
      openai: {
        configured: openAiConfig.hasKey,
        maskedKey: openAiConfig.maskedKey,
        model: openAiConfig.model,
      },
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
      openaiApiKey,
      openaiModel,
    } = body;

    // Handle OpenAI API key persistence in .env
    if (openaiApiKey !== undefined || openaiModel !== undefined) {
      try {
        const envPath = path.join(process.cwd(), '.env');
        let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';

        if (openaiApiKey !== undefined) {
          process.env.OPENAI_API_KEY = openaiApiKey.trim();
          if (envContent.includes('OPENAI_API_KEY=')) {
            envContent = envContent.replace(/OPENAI_API_KEY=.*/g, `OPENAI_API_KEY="${openaiApiKey.trim()}"`);
          } else {
            envContent += `\nOPENAI_API_KEY="${openaiApiKey.trim()}"`;
          }
        }

        if (openaiModel !== undefined) {
          process.env.OPENAI_MODEL = openaiModel.trim();
          if (envContent.includes('OPENAI_MODEL=')) {
            envContent = envContent.replace(/OPENAI_MODEL=.*/g, `OPENAI_MODEL="${openaiModel.trim()}"`);
          } else {
            envContent += `\nOPENAI_MODEL="${openaiModel.trim()}"`;
          }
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

    const openAiConfig = getOpenAIConfig();

    return NextResponse.json({
      ...updated,
      pinHash: updated.pinHash ? '******' : null,
      openai: {
        configured: openAiConfig.hasKey,
        maskedKey: openAiConfig.maskedKey,
        model: openAiConfig.model,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

