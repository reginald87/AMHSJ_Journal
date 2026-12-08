import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createLogger } from '@/lib/logger';
import { logAudit, getRequestMeta } from '@/lib/audit';

const logger = createLogger('AdminArticle');
const MANAGER_ROLES = ['ADMIN', 'EDITOR_ASSISTANT'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !MANAGER_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { publishedAt } = body as { publishedAt?: string | null };

    const data: Record<string, unknown> = {};
    if (publishedAt !== undefined) {
      if (publishedAt === null || publishedAt === '') {
        data.publishedAt = null;
      } else {
        const d = new Date(publishedAt);
        if (Number.isNaN(d.getTime())) {
          return NextResponse.json({ error: 'Invalid publication date' }, { status: 400 });
        }
        data.publishedAt = d;
      }
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const article = await prisma.article.update({
      where: { id },
      data,
      select: { id: true, title: true, publishedAt: true, isPublished: true },
    });

    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'ARTICLE_UPDATE', entityType: 'Article', entityId: id, details: data, ...meta });

    return NextResponse.json(article);
  } catch (error) {
    logger.error('Error updating article', error);
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 });
  }
}

