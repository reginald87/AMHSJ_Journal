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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: any = {};
    if (volumeId && volumeId !== 'all') where.volumeId = volumeId;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { doi: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        include: {
          volume: { select: { id: true, number: true, year: true, title: true } },
          authors: { orderBy: { position: 'asc' }, select: { firstName: true, lastName: true, email: true, isCorresponding: true } },
          manuscript: { select: { id: true, status: true, correspondingAuthor: { select: { firstName: true, lastName: true, email: true } } } },
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.article.count({ where }),
    ]);

    return NextResponse.json({
      articles,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('Error fetching articles', error);
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 });
  }
}
