import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createLogger } from '@/lib/logger';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { logAudit, getRequestMeta } from '@/lib/audit';

const logger = createLogger('ReviewerReviews');

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const contentType = request.headers.get('content-type') || '';
    let decision: string | undefined;
    let originality: number | undefined;
    let methodology: number | undefined;
    let significance: number | undefined;
    let clarity: number | undefined;
    let commentsToEditor: string | undefined;
    let commentsToAuthor: string | undefined;
    let confidentialNotes: string | undefined;
    let attachmentUrl: string | undefined;
    let attachmentName: string | undefined;

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      decision = (form.get('decision') as string) || undefined;
      originality = form.get('originality') ? Number(form.get('originality')) : undefined;
      methodology = form.get('methodology') ? Number(form.get('methodology')) : undefined;
      significance = form.get('significance') ? Number(form.get('significance')) : undefined;
      clarity = form.get('clarity') ? Number(form.get('clarity')) : undefined;
      commentsToEditor = (form.get('commentsToEditor') as string) || undefined;
      commentsToAuthor = (form.get('commentsToAuthor') as string) || undefined;
      confidentialNotes = (form.get('confidentialNotes') as string) || undefined;
      const file = form.get('attachment') as File | null;
      if (file && file.size > 0) {
        const uploadDir = join(process.cwd(), 'uploads', 'reviews');
        if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });
        const safe = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filename = `${Date.now()}-${id}-${safe}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(join(uploadDir, filename), buffer);
        attachmentUrl = `/api/uploads/reviews/${filename}`;
        attachmentName = file.name;
      }
    } else {
      const body = await request.json();
      decision = body.decision;
      originality = body.originality !== undefined ? Number(body.originality) : undefined;
      methodology = body.methodology !== undefined ? Number(body.methodology) : undefined;
      significance = body.significance !== undefined ? Number(body.significance) : undefined;
      clarity = body.clarity !== undefined ? Number(body.clarity) : undefined;
      commentsToEditor = body.commentsToEditor;
      commentsToAuthor = body.commentsToAuthor;
      confidentialNotes = body.confidentialNotes;
    }

    const review = await prisma.review.findUnique({
      where: { id },
      include: {
        manuscript: { select: { id: true, title: true, assignedEditorId: true } },
      },
    });

    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    if (review.reviewerId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (review.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Review has already been submitted' }, { status: 400 });
    }

    const updateData: any = {
      status: 'COMPLETED',
      submittedAt: new Date(),
    };

    if (decision) updateData.decision = decision;
    if (originality !== undefined) updateData.originality = originality;
    if (methodology !== undefined) updateData.methodology = methodology;
    if (significance !== undefined) updateData.significance = significance;
    if (clarity !== undefined) updateData.clarity = clarity;
    if (commentsToEditor !== undefined) updateData.commentsToEditor = commentsToEditor;
    if (commentsToAuthor !== undefined) updateData.commentsToAuthor = commentsToAuthor;
    if (confidentialNotes !== undefined) updateData.confidentialNotes = confidentialNotes;
    if (attachmentUrl) { updateData.attachmentUrl = attachmentUrl; updateData.attachmentName = attachmentName; }

    const updatedReview = await prisma.review.update({
      where: { id },
      data: updateData,
    });

    try {
      if (review.manuscript.assignedEditorId) {
        const reviewer = await prisma.user.findUnique({
          where: { id: session.user.id },
          select: { firstName: true, lastName: true },
        });

        await prisma.notification.create({
          data: {
            userId: review.manuscript.assignedEditorId,
            type: 'REVIEW_SUBMITTED',
            title: 'Review Submitted',
            message: `${reviewer?.firstName || ''} ${reviewer?.lastName || ''} has submitted a review for "${review.manuscript.title}".`,
            data: JSON.stringify({ manuscriptId: review.manuscriptId, reviewId: id }),
          },
        });
      }
    } catch (notifError) {
      logger.error('Failed to create notification', notifError);
    }

    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'REVIEW_SUBMITTED', entityType: 'Review', entityId: id, details: { manuscriptId: review.manuscriptId, decision }, ...meta });

    return NextResponse.json(updatedReview);
  } catch (error) {
    logger.error('Error submitting review', error);
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}
