import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { createLogger } from '@/lib/logger';

const logger = createLogger('UserPassword');

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { currentPassword, newPassword } = body as { currentPassword?: string; newPassword?: string };

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current and new password are required' }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'New password must be at least 8 characters' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, passwordHash: true } });
    if (!user?.passwordHash) {
      return NextResponse.json({ error: 'Password login is not enabled for this account' }, { status: 400 });
    }

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

    const meta = getRequestMeta(request);
    await logAudit({ userId: user.id, action: 'PASSWORD_CHANGED', entityType: 'User', entityId: user.id, details: { self: true }, ...meta });

    return NextResponse.json({ message: 'Password updated successfully' });
  } catch (error) {
    logger.error('Error changing password', error);
    return NextResponse.json({ error: 'Failed to update password' }, { status: 500 });
  }
}
