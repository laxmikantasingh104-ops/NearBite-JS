import { AuditLog, BusinessChangeHistory, Notification } from '../models/index.js';

export async function recordAuditLog({
  actorId,
  actorRole,
  action,
  targetType,
  targetId = null,
  summary,
  metadata = {},
  req = null,
}) {
  try {
    await AuditLog.create({
      actor: actorId || null,
      actorRole: actorRole || 'SYSTEM',
      action,
      targetType,
      targetId: targetId ? String(targetId) : null,
      summary,
      metadata,
      ipAddress: req?.ip || null,
      userAgent: req?.get?.('user-agent')?.slice(0, 300) || null,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record:', err.message);
  }
}

export async function recordBusinessChange({
  businessId,
  changedBy,
  changeType,
  summary,
  previousValue = null,
  newValue = null,
}) {
  try {
    await BusinessChangeHistory.create({
      business: businessId,
      changedBy,
      changeType,
      summary,
      previousValue,
      newValue,
    });
  } catch (err) {
    console.error('[BusinessChangeHistory] Failed to record:', err.message);
  }
}

export async function createNotification({ userId, type, title, message, link = null, metadata = {} }) {
  try {
    if (!userId) return;
    await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
      metadata,
    });
  } catch (err) {
    console.error('[Notification] Failed to create:', err.message);
  }
}
