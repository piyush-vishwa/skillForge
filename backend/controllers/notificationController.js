import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const findOwned = async (userId, id) => {
  const notification = await Notification.findOne({ _id: id, user: userId });
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
};

// GET /api/notifications?limit=20&unread=true
// When the user turned notifications off in Settings, the list is empty.
export const listNotifications = asyncHandler(async (req, res) => {
  const enabled = req.user.preferences?.notificationsEnabled !== false;
  if (!enabled) {
    return res.json({ success: true, data: [], meta: { unreadCount: 0, enabled: false } });
  }

  const parsed = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(parsed) ? Math.min(50, Math.max(1, parsed)) : 20;

  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.read = false;

  const [items, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);

  return res.json({
    success: true,
    data: items.map((item) => item.toJSON()),
    meta: { unreadCount, enabled: true },
  });
});

// PATCH /api/notifications/read-all
export const markAllRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true, readAt: new Date() } }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read',
    data: { updated: result.modifiedCount },
  });
});

// PATCH /api/notifications/:id/read
export const markRead = asyncHandler(async (req, res) => {
  const notification = await findOwned(req.user._id, req.params.id);

  if (!notification.read) {
    notification.read = true;
    notification.readAt = new Date();
    await notification.save();
  }

  res.json({ success: true, data: { notification: notification.toJSON() } });
});

// DELETE /api/notifications/:id
export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!notification) throw ApiError.notFound('Notification not found');

  res.json({
    success: true,
    message: 'Notification deleted',
    data: { id: String(notification._id) },
  });
});