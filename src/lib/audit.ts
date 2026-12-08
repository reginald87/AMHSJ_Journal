import { prisma } from '@/lib/prisma';
import { createLogger } from '@/lib/logger';

const logger = createLogger('Audit');

export async function logAudit(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId || null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        details: params.details === undefined ? null : (typeof params.details === 'string' ? params.details : JSON.stringify(params.details)),
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
      },
    });
  } catch (error) {
    logger.error('Failed to write audit log', error);
  }
}

export function getRequestMeta(request: Request) {
  const h = (request as any).headers;
  const xf = h?.get?.('x-forwarded-for') || '';
  const ip = (xf.split(',')[0] || '').trim() || h?.get?.('x-real-ip') || null;
  const userAgent = h?.get?.('user-agent') || null;
  return { ipAddress: ip, userAgent };
}
