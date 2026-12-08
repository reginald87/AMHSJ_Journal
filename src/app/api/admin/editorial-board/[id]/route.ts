import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sendEmail, getEditorialBoardCredentialsEmailTemplate } from '@/lib/email';
import { createLogger } from '@/lib/logger';
import { logAudit, getRequestMeta } from '@/lib/audit';

const logger = createLogger('EditorialBoardMember');

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const {
      firstName,
      lastName,
      middleName,
      email,
      affiliation,
      department,
      orcid,
      bio,
      role,
      isActive,
      password,
    } = body;

    const existing = await prisma.editorialRole.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Editorial role not found' }, { status: 404 });
    }

    const normalizedEmail = String(email || existing.user.email).toLowerCase().trim();
    const userData: Record<string, unknown> = {
      firstName,
      lastName,
      middleName: middleName || null,
      email: normalizedEmail,
      affiliation,
      department: department || null,
      orcid: orcid || null,
      bio: bio || null,
    };
    let issuedPassword: string | null = null;
    if (password) {
      userData.passwordHash = await bcrypt.hash(password, 12);
      userData.status = 'ACTIVE';
      userData.emailVerified = existing.user.emailVerified ?? new Date();
      issuedPassword = password;
    }

    await prisma.user.update({
      where: { id: existing.userId },
      data: userData,
    });

    const editorialRole = await prisma.editorialRole.update({
      where: { id },
      data: {
        role,
        isActive,
      },
      include: { user: true },
    });

    if (issuedPassword) {
      try {
        const template = getEditorialBoardCredentialsEmailTemplate(
          String(firstName || existing.user.firstName),
          normalizedEmail,
          issuedPassword,
          String(role || existing.role).replace(/_/g, ' ').toLowerCase()
        );
        await sendEmail({ to: normalizedEmail, subject: template.subject, html: template.html });
      } catch (emailError) {
        logger.error('Failed to send editorial board credentials email', emailError);
      }
    }

    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'EDITORIAL_BOARD_UPDATE', entityType: 'EditorialRole', entityId: id, details: { email: normalizedEmail, role, isActive, passwordReset: Boolean(issuedPassword) }, ...meta });
    return NextResponse.json({ ...editorialRole, credentialsEmailed: Boolean(issuedPassword) });
  } catch (error) {
    logger.error('Error updating editorial board member', error);
    return NextResponse.json({ error: 'Failed to update editorial board member' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await prisma.editorialRole.delete({ where: { id } });
    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'EDITORIAL_BOARD_DELETE', entityType: 'EditorialRole', entityId: id, ...meta });
    return NextResponse.json({ message: 'Editorial board member removed successfully' });
  } catch (error) {
    logger.error('Error deleting editorial board member', error);
    return NextResponse.json({ error: 'Failed to remove editorial board member' }, { status: 500 });
  }
}

