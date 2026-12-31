import { NextRequest, NextResponse } from 'next/server';
import { translateTexts } from '@/lib/translate/deepl';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const texts = body?.texts;
  const targetLang = body?.targetLang;

  if (!Array.isArray(texts) || typeof targetLang !== 'string') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const translations = await translateTexts(texts, targetLang.toUpperCase() as 'EN' | 'FR');
  return NextResponse.json({ translations });
}
