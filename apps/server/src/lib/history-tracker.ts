import type { Context } from './context';
import { db } from '@repo/database';
import { history, historyActionEnum, historyResourceTypeEnum } from '@repo/database';

export type TrackAccessOptions = {
  context: Context & {
    profile?: {
      id: string;
    };
    tenant?: {
      organizationId?: string | null;
      clinicId?: string | null;
    };
  };
  action: (typeof historyActionEnum.enumValues)[number];
  resourceType: (typeof historyResourceTypeEnum.enumValues)[number];
  resourceId?: string;
  changes?: unknown;
  success?: boolean;
  failureReason?: string;
  request?: Request;
};

export async function trackAccess({
  context,
  action,
  resourceType,
  resourceId,
  changes,
  success = true,
  failureReason,
  request
}: TrackAccessOptions) {
  try {
    // Extraire les informations de la requête si disponible
    let ip: string | undefined;
    let userAgent: string | undefined;
    let device: string | undefined;
    let browser: string | undefined;
    let os: string | undefined;

    if (request) {
      const forwarded = request.headers.get('x-forwarded-for');
      const realIp = request.headers.get('x-real-ip');
      ip = forwarded?.split(',')[0]?.trim() || realIp || undefined;

      userAgent = request.headers.get('user-agent') || undefined;

      // Extraction simple du navigateur et de l'OS depuis le user-agent
      if (userAgent) {
        if (userAgent.includes('Chrome')) browser = 'Chrome';
        else if (userAgent.includes('Firefox')) browser = 'Firefox';
        else if (userAgent.includes('Safari')) browser = 'Safari';
        else if (userAgent.includes('Edge')) browser = 'Edge';

        if (userAgent.includes('Windows')) os = 'Windows';
        else if (userAgent.includes('Mac')) os = 'macOS';
        else if (userAgent.includes('Linux')) os = 'Linux';
        else if (userAgent.includes('Android')) os = 'Android';
        else if (userAgent.includes('iOS')) os = 'iOS';

        if (userAgent.includes('Mobile')) device = 'Mobile';
        else if (userAgent.includes('Tablet')) device = 'Tablet';
        else device = 'Desktop';
      }
    }

    await db.insert(history).values({
      userId: context.session?.user.id || '',
      sessionId: context.session?.session.id || '',
      action,
      resourceType,
      resourceId,
      accessSource: 'WEB_APP', // Par défaut, peut être ajusté selon le contexte
      organizationId: context.tenant?.organizationId,
      clinicId: context.tenant?.clinicId,
      profileId: context.profile?.id,
      ip,
      userAgent,
      device,
      browser,
      os,
      description: createDescription(action, resourceType, resourceId),
      changes: changes ?? undefined,
      success,
      failureReason
    });
  } catch (error) {
    // Log l'erreur mais ne pas faire échouer l'opération principale
    console.error("Erreur lors du tracking de l'accès:", error);
  }
}

export async function trackFailedRequest({
  context,
  request,
  status,
  failureReason
}: {
  context: Context;
  request: Request;
  status: number;
  failureReason?: string;
}) {
  if (!context.session?.user) {
    return;
  }

  await trackAccess({
    context,
    request,
    action: 'OTHER',
    resourceType: 'OTHER',
    success: false,
    failureReason: failureReason || `HTTP ${status}`,
    changes: {
      method: request.method,
      path: new URL(request.url).pathname,
      status
    }
  });
}

// Fonction helper pour créer des descriptions automatiques
export function createDescription(action: string, resourceType: string, resourceId?: string): string {
  const resourceTypeMap = {
    PROFILE: 'profile',
    DOCUMENT: 'document',
    DIAGNOSIS: 'diagnosis',
    APPOINTMENT: 'appointment',
    DOCTOR: 'doctor',
    WEARABLE_CONNECTION: 'wearable connection',
    WEARABLE_METRIC: 'wearable metric',
    OTHER: 'resource'
  };

  const actionMap = {
    CREATE: 'creation',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'deletion',
    EXPORT: 'export',
    PRINT: 'print',
    SHARE: 'share',
    LOGIN: 'login',
    LOGOUT: 'logout',
    GRANT_ACCESS: 'access granted',
    REVOKE_ACCESS: 'access revoked',
    OTHER: 'operation'
  };

  const resourceName = resourceTypeMap[resourceType as keyof typeof resourceTypeMap] || 'resource';
  const actionName = actionMap[action as keyof typeof actionMap] || 'operation';

  if (resourceId) {
    return `${actionName} of ${resourceName} ${resourceId}`;
  }
  return `${actionName} of ${resourceName}`;
}
