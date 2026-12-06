import { NextResponse } from 'next/server';
import { listCategories, listSkills } from '@/lib/data/jobs-repository';

export async function GET() {
  try {
    const [categories, skills] = await Promise.all([listCategories(), listSkills()]);
    return NextResponse.json({ categories, skills });
  } catch {
    return NextResponse.json({ error: 'Failed to load taxonomy.' }, { status: 500 });
  }
}
