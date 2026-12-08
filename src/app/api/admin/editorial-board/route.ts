import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sendEmail, getEditorialBoardCredentialsEmailTemplate } from '@/lib/email';
import { createLogger } from '@/lib/logger';
import { logAudit, getRequestMeta } from '@/lib/audit';

const logger = createLogger('EditorialBoard');

const VIEWER_ROLES = ['ADMIN', 'EDITOR_ASSISTANT'];

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !VIEWER_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const where: any = { isActive: true };
    if (search) {
      where.OR = [
        { user: { firstName: { contains: search } } },
        { user: { lastName: { contains: search } } },
        { user: { email: { contains: search } } },
      ];
    }

    const [editorialBoard, total] = await Promise.all([
      prisma.editorialRole.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              middleName: true,
              email: true,
              affiliation: true,
              department: true,
              orcid: true,
              bio: true,
            },
          },
        },
        orderBy: [
          { role: 'asc' },
          { user: { lastName: 'asc' } },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.editorialRole.count({ where }),
    ]);

    return NextResponse.json({ editors: editorialBoard, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    logger.error('Error fetching editorial board', error);
    return NextResponse.json({ error: 'Failed to fetch editorial board' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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
      isActive = true,
      password,
    } = body;

    if (!firstName || !lastName || !email || !affiliation || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const journal = await prisma.journal.findFirst({ where: { isActive: true } });
    if (!journal) {
      return NextResponse.json({ error: 'No active journal found' }, { status: 400 });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const roleToUserRole: Record<string, string> = {
      EDITOR_IN_CHIEF: 'EDITOR_IN_CHIEF',
      DEPUTY_EDITOR_IN_CHIEF: 'DEPUTY_EDITOR_IN_CHIEF',
      ASSOCIATE_EDITOR: 'ASSOCIATE_EDITOR',
      EDITOR: 'EDITOR',
      INTERNATIONAL_EDITOR: 'EDITOR',
      REVIEWER: 'REVIEWER',
    };
    const mappedUserRole = roleToUserRole[role] || 'EDITOR';

    let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    const userData = {
      firstName,
      lastName,
      middleName: middleName || null,
      affiliation,
      department: department || null,
      orcid: orcid || null,
      bio: bio || null,
    };
    let issuedPassword: string | null = null;
    let isNewUser = false;

    if (!user) {
      const tempPassword = password || 'changeme123';
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          ...userData,
          role: mappedUserRole as any,
          status: 'ACTIVE',
          passwordHash: await bcrypt.hash(tempPassword, 12),
          emailVerified: new Date(),
        },
      });
      issuedPassword = tempPassword;
      isNewUser = true;
    } else {
      const updateData: Record<string, unknown> = {
        ...userData,
        status: 'ACTIVE',
        emailVerified: user.emailVerified ?? new Date(),
      };
      if (user.role === 'AUTHOR' || user.role === 'REVIEWER') {
        updateData.role = mappedUserRole;
      }
      if (password) {
        updateData.passwordHash = await bcrypt.hash(password, 12);
        issuedPassword = password;
      }
      user = await prisma.user.update({
        where: { email: normalizedEmail },
        data: updateData,
      });
    }

    const editorialRole = await prisma.editorialRole.create({
      data: {
        userId: user.id,
        journalId: journal.id,
        role,
        isActive,
      },
      include: { user: true },
    });

    if (issuedPassword) {
      try {
        const roleLabel = String(role).replace(/_/g, ' ').toLowerCase();
        const template = getEditorialBoardCredentialsEmailTemplate(firstName, normalizedEmail, issuedPassword, roleLabel);
        await sendEmail({ to: normalizedEmail, subject: template.subject, html: template.html });
      } catch (emailError) {
        logger.error('Failed to send editorial board credentials email', emailError);
      }
    }

    const meta = getRequestMeta(request);
    await logAudit({ userId: session.user.id, action: 'EDITORIAL_BOARD_CREATE', entityType: 'EditorialRole', entityId: editorialRole.id, details: { email: normalizedEmail, role, isNewUser }, ...meta });
    return NextResponse.json({ ...editorialRole, credentialsEmailed: Boolean(issuedPassword), isNewUser }, { status: 201 });
  } catch (error) {
    logger.error('Error creating editorial board member', error);
    return NextResponse.json({ error: 'Failed to create editorial board member' }, { status: 500 });
  }
}

