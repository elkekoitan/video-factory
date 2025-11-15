import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';

const router = express.Router();

/**
 * Get all reminders for the authenticated user
 */
router.get('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { reminderType, isCompleted, upcoming } = req.query;

    let query = 'SELECT * FROM reminders WHERE userId = ?';
    const params: any[] = [userId];

    if (reminderType) {
      query += ' AND reminderType = ?';
      params.push(reminderType);
    }

    if (isCompleted !== undefined) {
      query += ' AND isCompleted = ?';
      params.push(isCompleted === 'true' ? 1 : 0);
    }

    if (upcoming === 'true') {
      query += ' AND reminderTime >= datetime("now") AND isCompleted = 0';
    }

    query += ' ORDER BY reminderTime ASC';

    const reminders = db.prepare(query).all(...params);

    // Parse recurring pattern if exists
    const formattedReminders = reminders.map((reminder: any) => ({
      ...reminder,
      recurringPattern: reminder.recurringPattern ? JSON.parse(reminder.recurringPattern) : null
    }));

    res.json({ reminders: formattedReminders });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get upcoming reminders (next 7 days)
 */
router.get('/upcoming', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const reminders = db.prepare(`
      SELECT * FROM reminders
      WHERE userId = ?
        AND isCompleted = 0
        AND reminderTime >= datetime('now')
        AND reminderTime <= datetime('now', '+7 days')
      ORDER BY reminderTime ASC
    `).all(userId);

    res.json({ reminders });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create a new reminder
 */
router.post('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const {
      title,
      description,
      reminderType,
      reminderTime,
      isRecurring,
      recurringPattern,
      relatedContentId
    } = req.body;

    if (!title || !reminderTime) {
      return res.status(400).json({ error: 'Title and reminder time are required' });
    }

    const result = db.prepare(`
      INSERT INTO reminders
      (userId, title, description, reminderType, reminderTime, isRecurring, recurringPattern, relatedContentId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      title,
      description,
      reminderType || 'custom',
      reminderTime,
      isRecurring ? 1 : 0,
      recurringPattern ? JSON.stringify(recurringPattern) : null,
      relatedContentId
    );

    const reminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ reminder });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update a reminder
 */
router.put('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const reminderId = req.params.id;
    const {
      title,
      description,
      reminderType,
      reminderTime,
      isRecurring,
      recurringPattern,
      isCompleted,
      relatedContentId
    } = req.body;

    // Verify ownership
    const existing = db.prepare(`
      SELECT id FROM reminders WHERE id = ? AND userId = ?
    `).get(reminderId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (reminderType !== undefined) {
      updates.push('reminderType = ?');
      values.push(reminderType);
    }
    if (reminderTime !== undefined) {
      updates.push('reminderTime = ?');
      values.push(reminderTime);
    }
    if (isRecurring !== undefined) {
      updates.push('isRecurring = ?');
      values.push(isRecurring ? 1 : 0);
    }
    if (recurringPattern !== undefined) {
      updates.push('recurringPattern = ?');
      values.push(recurringPattern ? JSON.stringify(recurringPattern) : null);
    }
    if (isCompleted !== undefined) {
      updates.push('isCompleted = ?');
      values.push(isCompleted ? 1 : 0);
    }
    if (relatedContentId !== undefined) {
      updates.push('relatedContentId = ?');
      values.push(relatedContentId);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(reminderId, userId);

    db.prepare(`
      UPDATE reminders
      SET ${updates.join(', ')}
      WHERE id = ? AND userId = ?
    `).run(...values);

    const updated = db.prepare('SELECT * FROM reminders WHERE id = ?').get(reminderId);
    res.json({ reminder: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Mark reminder as completed
 */
router.post('/:id/complete', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const reminderId = req.params.id;

    const reminder = db.prepare(`
      SELECT * FROM reminders WHERE id = ? AND userId = ?
    `).get(reminderId, userId) as any;

    if (!reminder) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    db.prepare(`
      UPDATE reminders
      SET isCompleted = 1
      WHERE id = ?
    `).run(reminderId);

    // If recurring, create next instance
    if (reminder.isRecurring && reminder.recurringPattern) {
      const pattern = JSON.parse(reminder.recurringPattern);
      const nextReminderTime = calculateNextReminderTime(reminder.reminderTime, pattern);

      if (nextReminderTime) {
        db.prepare(`
          INSERT INTO reminders
          (userId, title, description, reminderType, reminderTime, isRecurring, recurringPattern, relatedContentId)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          reminder.title,
          reminder.description,
          reminder.reminderType,
          nextReminderTime,
          1,
          reminder.recurringPattern,
          reminder.relatedContentId
        );
      }
    }

    const updated = db.prepare('SELECT * FROM reminders WHERE id = ?').get(reminderId);
    res.json({ reminder: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete a reminder
 */
router.delete('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const reminderId = req.params.id;

    const result = db.prepare(`
      DELETE FROM reminders
      WHERE id = ? AND userId = ?
    `).run(reminderId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    res.json({ message: 'Reminder deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get reminder statistics
 */
router.get('/stats', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const totalReminders = db.prepare(`
      SELECT COUNT(*) as count FROM reminders WHERE userId = ?
    `).get(userId) as any;

    const completedReminders = db.prepare(`
      SELECT COUNT(*) as count FROM reminders WHERE userId = ? AND isCompleted = 1
    `).get(userId) as any;

    const upcomingReminders = db.prepare(`
      SELECT COUNT(*) as count FROM reminders
      WHERE userId = ? AND isCompleted = 0 AND reminderTime >= datetime('now')
    `).get(userId) as any;

    const overdueReminders = db.prepare(`
      SELECT COUNT(*) as count FROM reminders
      WHERE userId = ? AND isCompleted = 0 AND reminderTime < datetime('now')
    `).get(userId) as any;

    const byType = db.prepare(`
      SELECT reminderType, COUNT(*) as count
      FROM reminders
      WHERE userId = ? AND isCompleted = 0
      GROUP BY reminderType
    `).all(userId);

    res.json({
      stats: {
        total: totalReminders.count,
        completed: completedReminders.count,
        upcoming: upcomingReminders.count,
        overdue: overdueReminders.count,
        byType
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Helper function to calculate next reminder time for recurring reminders
 */
function calculateNextReminderTime(currentTime: string, pattern: any): string | null {
  const current = new Date(currentTime);
  const { frequency, interval } = pattern; // frequency: 'daily' | 'weekly' | 'monthly', interval: number

  switch (frequency) {
    case 'daily':
      current.setDate(current.getDate() + (interval || 1));
      break;
    case 'weekly':
      current.setDate(current.getDate() + (7 * (interval || 1)));
      break;
    case 'monthly':
      current.setMonth(current.getMonth() + (interval || 1));
      break;
    default:
      return null;
  }

  return current.toISOString();
}

export default router;
