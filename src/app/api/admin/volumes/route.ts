import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createLogger } from '@/lib/logger';
import { logAudit, getRequestMeta } from '@/lib/audit';

const logger = createLogger('AdminVolumes');

const VIEWER_ROLES = ['ADMIN', 'EDITOR_ASSISTANT', 'EDITOR', 'EDITOR_IN_CHIEF', 'DEPUTY_EDITOR_IN_CHIEF', 'ASSOCIATE_EDITOR'];

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !VIEWER_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const wantsPagination = searchParams.has('page') || searchParams.has('limit');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!wantsPagination) {
      const volumes = await prisma.volume.findMany({
        orderBy: { number: 'desc' },
        include: { _count: { select: { articles: true } } },
      });
      return NextResponse.json(volumes);
    }

    const [volumes, total] = await Promise.all([
      prisma.volume.findMany({
        orderBy: { number: 'desc' },
        include: { _count: { select: { articles: true } } },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.volume.count(),
    ]);

    return NextResponse.json({ volumes, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    logger.error('Error fetching volumes', error);
    return NextResponse.json({ error: 'Failed to fetch volumes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { number, year, title, description, coverImage, isPublished } = body;

    if (!number || !year) {
      return NextResponse.json({ error: 'Volume number and year are required' }, { status: 400 });
    }

    const journal = await prisma.journal.findFirst({ where: { isActive: true } });
    if (!journal) {
      return NextResponse.json({ error: 'No active journal found' }, { status: 400 });
    }

    const existing = await prisma.volume.findFirst({ where: { journalId: journal.id, number: parseInt(number) } });
    if (existing) {
      return NextResponse.json({ error: 'Volume number already exists' }, { status: 400 });
    }

    const volume = await prisma.volume.create({
      data: {
        journalId: journal.id,
        number: parseInt(number),
        year: parseInt(year),
        title: title || null,
        description: description || null,
        coverImage: coverImage || null,
        isPublished: isPublished ?? false,
      },
    });

    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'VOLUME_CREATE', entityType: 'Volume', entityId: volume.id, details: { number: volume.number, year: volume.year }, ...meta });

    return NextResponse.json(volume, { status: 201 });
  } catch (error) {
    logger.error('Error creating volume', error);
    return NextResponse.json({ error: 'Failed to create volume' }, { status: 500 });
  }
}
