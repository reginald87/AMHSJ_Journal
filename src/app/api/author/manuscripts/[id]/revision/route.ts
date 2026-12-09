import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { createLogger } from '@/lib/logger';

const logger = createLogger('ManuscriptRevision');

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const manuscript = await prisma.manuscript.findUnique({
      where: { id },
      include: { correspondingAuthor: { select: { id: true } }, authors: { select: { userId: true, email: true } } },
    });
    if (!manuscript) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const isAuthor = manuscript.correspondingAuthorId === session.user.id ||
      manuscript.authors.some((a) => a.userId === session.user.id || a.email === session.user.email);
    if (!isAuthor) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    if (!['UNDER_REVISION', 'SUBMITTED', 'UNDER_REVIEW'].includes(manuscript.status)) {
      return NextResponse.json({ error: 'Manuscript is not in a revision-eligible state' }, { status: 400 });
    }

    const form = await request.formData();
    const file = form.get('file') as File | null;
    const changeNotes = (form.get('changeNotes') as string) || 'Author revision upload';
    if (!file || file.size === 0) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const uploadDir = join(process.cwd(), 'uploads', 'manuscripts');
    if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const timestamp = Date.now();
    const safe = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filename = `${timestamp}-rev-${safe}`;
    await writeFile(join(uploadDir, filename), buffer);
    const fileUrl = `/api/uploads/manuscripts/${filename}`;

    const nextVersion = (manuscript.currentVersion || 1) + 1;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.manuscriptFile.updateMany({ where: { manuscriptId: id, isPrimary: true }, data: { isPrimary: false } });
      await tx.manuscriptFile.create({
        data: {
          manuscriptId: id,
          fileName: file.name,
          fileUrl,
          fileSize: buffer.length,
          mimeType: file.type || 'application/octet-stream',
          fileType: 'MANUSCRIPT',
          version: nextVersion,
          isPrimary: true,
        },
      });
      await tx.manuscriptVersion.create({
        data: {
          manuscriptId: id,
          version: nextVersion,
          title: manuscript.title,
          abstract: manuscript.abstract,
          keywords: manuscript.keywords,
          fileUrl,
          fileName: file.name,
          fileSize: buffer.length,
          submittedById: session.user.id,
          changeNotes,
        },
      });
      const m = await tx.manuscript.update({
        where: { id },
        data: {
          currentVersion: nextVersion,
          status: 'UNDER_REVIEW',
          submittedVersion: manuscript.submittedVersion || `v${manuscript.currentVersion}`,
        },
      });

      if (manuscript.assignedEditorId) {
        await tx.notification.create({
          data: {
            userId: manuscript.assignedEditorId,
            type: 'MANUSCRIPT_REVISION_SUBMITTED',
            title: 'Revision Uploaded',
            message: `A revised version (v${nextVersion}) was uploaded for "${manuscript.title}".`,
            data: JSON.stringify({ manuscriptId: id, version: nextVersion }),
          },
        });
      }
      return m;
    });

    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'MANUSCRIPT_REVISION_UPLOADED', entityType: 'Manuscript', entityId: id, details: { version: nextVersion, fileName: file.name }, ...meta });

    return NextResponse.json({ message: 'Revision uploaded', version: nextVersion, manuscriptId: updated.id });
  } catch (error) {
    logger.error('Error uploading revision', error);
    return NextResponse.json({ error: 'Failed to upload revision' }, { status: 500 });
  }
}
