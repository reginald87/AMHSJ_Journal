import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createLogger } from '@/lib/logger';

const logger = createLogger('AdminArticles');
const MANAGER_ROLES = ['ADMIN', 'EDITOR_ASSISTANT'];

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !MANAGER_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const volumeId = searchParams.get('volumeId') || '';

    const where: any = {};
    if (volumeId && volumeId !== 'all') where.volumeId = volumeId;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { doi: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    const articles = await prisma.article.findMany({
      where,
      include: {
        volume: { select: { id: true, number: true, year: true, title: true } },
        authors: { orderBy: { sortOrder: 'asc' }, select: { firstName: true, lastName: true, email: true, isCorresponding: true } },
        manuscript: { select: { id: true, status: true, correspondingAuthor: { select: { firstName: true, lastName: true, email: true } } } },
        _count: { select: { articleViews: true, citations: true } },
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    });

    return NextResponse.json({ articles });
  } catch (error) {
    logger.error('Error fetching articles', error);
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 });
  }
}
