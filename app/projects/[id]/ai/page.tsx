'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import AIChatWorkspace from '@/components/ai/AIChatWorkspace';

export default function ProjectAiAssistantPage() {
  const params = useParams();
  const projectId = (params?.id as string) || '';

  return <AIChatWorkspace initialProjectId={projectId} />;
}
