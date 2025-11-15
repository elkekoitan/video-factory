import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';

const router = express.Router();

/**
 * Get all sponsorships for the authenticated user
 */
router.get('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { status, dealType } = req.query;

    let query = 'SELECT * FROM sponsorships WHERE userId = ?';
    const params: any[] = [userId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (dealType) {
      query += ' AND dealType = ?';
      params.push(dealType);
    }

    query += ' ORDER BY createdAt DESC';

    const sponsorships = db.prepare(query).all(...params);

    // Parse JSON fields
    const formattedSponsorships = sponsorships.map((item: any) => ({
      ...item,
      deliverables: item.deliverables ? JSON.parse(item.deliverables) : null,
      notes: item.notes ? JSON.parse(item.notes) : null
    }));

    res.json({ sponsorships: formattedSponsorships });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get a single sponsorship
 */
router.get('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const sponsorshipId = req.params.id;

    const sponsorship = db.prepare(`
      SELECT * FROM sponsorships
      WHERE id = ? AND userId = ?
    `).get(sponsorshipId, userId) as any;

    if (!sponsorship) {
      return res.status(404).json({ error: 'Sponsorship not found' });
    }

    // Parse JSON fields
    sponsorship.deliverables = sponsorship.deliverables ? JSON.parse(sponsorship.deliverables) : null;
    sponsorship.notes = sponsorship.notes ? JSON.parse(sponsorship.notes) : null;

    // Get associated ad campaigns
    const campaigns = db.prepare(`
      SELECT * FROM ad_campaigns
      WHERE sponsorshipId = ?
      ORDER BY createdAt DESC
    `).all(sponsorshipId);

    res.json({ sponsorship, campaigns });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create a new sponsorship
 */
router.post('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const {
      brandName,
      brandContact,
      brandEmail,
      dealType,
      platform,
      dealAmount,
      currency,
      status,
      startDate,
      endDate,
      deliverables,
      notes,
      contractUrl
    } = req.body;

    if (!brandName || !dealType) {
      return res.status(400).json({ error: 'Brand name and deal type are required' });
    }

    const result = db.prepare(`
      INSERT INTO sponsorships
      (userId, brandName, brandContact, brandEmail, dealType, platform, dealAmount, currency,
       status, startDate, endDate, deliverables, notes, contractUrl)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      brandName,
      brandContact,
      brandEmail,
      dealType,
      platform,
      dealAmount,
      currency || 'USD',
      status || 'pending',
      startDate,
      endDate,
      deliverables ? JSON.stringify(deliverables) : null,
      notes ? JSON.stringify(notes) : null,
      contractUrl
    );

    const sponsorship = db.prepare('SELECT * FROM sponsorships WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ sponsorship });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update a sponsorship
 */
router.put('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const sponsorshipId = req.params.id;
    const {
      brandName,
      brandContact,
      brandEmail,
      dealType,
      platform,
      dealAmount,
      currency,
      status,
      startDate,
      endDate,
      deliverables,
      notes,
      contractUrl
    } = req.body;

    // Verify ownership
    const existing = db.prepare(`
      SELECT id FROM sponsorships WHERE id = ? AND userId = ?
    `).get(sponsorshipId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Sponsorship not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];

    if (brandName !== undefined) {
      updates.push('brandName = ?');
      values.push(brandName);
    }
    if (brandContact !== undefined) {
      updates.push('brandContact = ?');
      values.push(brandContact);
    }
    if (brandEmail !== undefined) {
      updates.push('brandEmail = ?');
      values.push(brandEmail);
    }
    if (dealType !== undefined) {
      updates.push('dealType = ?');
      values.push(dealType);
    }
    if (platform !== undefined) {
      updates.push('platform = ?');
      values.push(platform);
    }
    if (dealAmount !== undefined) {
      updates.push('dealAmount = ?');
      values.push(dealAmount);
    }
    if (currency !== undefined) {
      updates.push('currency = ?');
      values.push(currency);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (startDate !== undefined) {
      updates.push('startDate = ?');
      values.push(startDate);
    }
    if (endDate !== undefined) {
      updates.push('endDate = ?');
      values.push(endDate);
    }
    if (deliverables !== undefined) {
      updates.push('deliverables = ?');
      values.push(JSON.stringify(deliverables));
    }
    if (notes !== undefined) {
      updates.push('notes = ?');
      values.push(JSON.stringify(notes));
    }
    if (contractUrl !== undefined) {
      updates.push('contractUrl = ?');
      values.push(contractUrl);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(sponsorshipId, userId);

    db.prepare(`
      UPDATE sponsorships
      SET ${updates.join(', ')}
      WHERE id = ? AND userId = ?
    `).run(...values);

    const updated = db.prepare('SELECT * FROM sponsorships WHERE id = ?').get(sponsorshipId);
    res.json({ sponsorship: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete a sponsorship
 */
router.delete('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const sponsorshipId = req.params.id;

    const result = db.prepare(`
      DELETE FROM sponsorships
      WHERE id = ? AND userId = ?
    `).run(sponsorshipId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Sponsorship not found' });
    }

    res.json({ message: 'Sponsorship deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get sponsorship statistics
 */
router.get('/stats/overview', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const stats = db.prepare(`
      SELECT
        status,
        COUNT(*) as count,
        SUM(dealAmount) as totalAmount
      FROM sponsorships
      WHERE userId = ?
      GROUP BY status
    `).all(userId);

    const totalEarnings = db.prepare(`
      SELECT SUM(dealAmount) as total
      FROM sponsorships
      WHERE userId = ? AND status IN ('active', 'completed')
    `).get(userId) as any;

    const byDealType = db.prepare(`
      SELECT
        dealType,
        COUNT(*) as count,
        AVG(dealAmount) as avgAmount
      FROM sponsorships
      WHERE userId = ?
      GROUP BY dealType
    `).all(userId);

    const activeSponsorships = db.prepare(`
      SELECT COUNT(*) as count FROM sponsorships
      WHERE userId = ? AND status = 'active'
    `).get(userId) as any;

    res.json({
      stats: {
        byStatus: stats,
        byDealType,
        totalEarnings: totalEarnings.total || 0,
        activeCount: activeSponsorships.count
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get ad campaigns
 */
router.get('/campaigns/all', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { status, platform } = req.query;

    let query = 'SELECT * FROM ad_campaigns WHERE userId = ?';
    const params: any[] = [userId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (platform) {
      query += ' AND platform = ?';
      params.push(platform);
    }

    query += ' ORDER BY createdAt DESC';

    const campaigns = db.prepare(query).all(...params);

    // Parse target audience
    const formattedCampaigns = campaigns.map((item: any) => ({
      ...item,
      targetAudience: item.targetAudience ? JSON.parse(item.targetAudience) : null
    }));

    res.json({ campaigns: formattedCampaigns });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create an ad campaign
 */
router.post('/campaigns', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const {
      sponsorshipId,
      campaignName,
      platform,
      adType,
      budget,
      startDate,
      endDate,
      targetAudience,
      status
    } = req.body;

    if (!campaignName || !platform || !adType) {
      return res.status(400).json({ error: 'Campaign name, platform, and ad type are required' });
    }

    // Verify sponsorship ownership if provided
    if (sponsorshipId) {
      const sponsorship = db.prepare(`
        SELECT id FROM sponsorships WHERE id = ? AND userId = ?
      `).get(sponsorshipId, userId);

      if (!sponsorship) {
        return res.status(404).json({ error: 'Sponsorship not found' });
      }
    }

    const result = db.prepare(`
      INSERT INTO ad_campaigns
      (userId, sponsorshipId, campaignName, platform, adType, budget, startDate, endDate, targetAudience, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      sponsorshipId,
      campaignName,
      platform,
      adType,
      budget,
      startDate,
      endDate,
      targetAudience ? JSON.stringify(targetAudience) : null,
      status || 'draft'
    );

    const campaign = db.prepare('SELECT * FROM ad_campaigns WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ campaign });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update ad campaign
 */
router.put('/campaigns/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const campaignId = req.params.id;
    const {
      campaignName,
      platform,
      adType,
      budget,
      spent,
      impressions,
      clicks,
      conversions,
      startDate,
      endDate,
      status,
      targetAudience
    } = req.body;

    // Verify ownership
    const existing = db.prepare(`
      SELECT id FROM ad_campaigns WHERE id = ? AND userId = ?
    `).get(campaignId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];

    if (campaignName !== undefined) {
      updates.push('campaignName = ?');
      values.push(campaignName);
    }
    if (platform !== undefined) {
      updates.push('platform = ?');
      values.push(platform);
    }
    if (adType !== undefined) {
      updates.push('adType = ?');
      values.push(adType);
    }
    if (budget !== undefined) {
      updates.push('budget = ?');
      values.push(budget);
    }
    if (spent !== undefined) {
      updates.push('spent = ?');
      values.push(spent);
    }
    if (impressions !== undefined) {
      updates.push('impressions = ?');
      values.push(impressions);
    }
    if (clicks !== undefined) {
      updates.push('clicks = ?');
      values.push(clicks);
    }
    if (conversions !== undefined) {
      updates.push('conversions = ?');
      values.push(conversions);
    }
    if (startDate !== undefined) {
      updates.push('startDate = ?');
      values.push(startDate);
    }
    if (endDate !== undefined) {
      updates.push('endDate = ?');
      values.push(endDate);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (targetAudience !== undefined) {
      updates.push('targetAudience = ?');
      values.push(JSON.stringify(targetAudience));
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(campaignId, userId);

    db.prepare(`
      UPDATE ad_campaigns
      SET ${updates.join(', ')}
      WHERE id = ? AND userId = ?
    `).run(...values);

    const updated = db.prepare('SELECT * FROM ad_campaigns WHERE id = ?').get(campaignId);
    res.json({ campaign: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete ad campaign
 */
router.delete('/campaigns/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const campaignId = req.params.id;

    const result = db.prepare(`
      DELETE FROM ad_campaigns
      WHERE id = ? AND userId = ?
    `).run(campaignId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    res.json({ message: 'Campaign deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get campaign performance metrics
 */
router.get('/campaigns/:id/metrics', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const campaignId = req.params.id;

    const campaign = db.prepare(`
      SELECT * FROM ad_campaigns
      WHERE id = ? AND userId = ?
    `).get(campaignId, userId) as any;

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    // Calculate metrics
    const metrics = {
      roi: campaign.budget > 0 ? ((campaign.conversions * 100 - campaign.spent) / campaign.spent) * 100 : 0,
      ctr: campaign.impressions > 0 ? (campaign.clicks / campaign.impressions) * 100 : 0,
      cpc: campaign.clicks > 0 ? campaign.spent / campaign.clicks : 0,
      cpa: campaign.conversions > 0 ? campaign.spent / campaign.conversions : 0,
      conversionRate: campaign.clicks > 0 ? (campaign.conversions / campaign.clicks) * 100 : 0,
      budgetUtilization: campaign.budget > 0 ? (campaign.spent / campaign.budget) * 100 : 0
    };

    res.json({
      campaign,
      metrics: {
        roi: metrics.roi.toFixed(2),
        ctr: metrics.ctr.toFixed(2),
        cpc: metrics.cpc.toFixed(2),
        cpa: metrics.cpa.toFixed(2),
        conversionRate: metrics.conversionRate.toFixed(2),
        budgetUtilization: metrics.budgetUtilization.toFixed(2)
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
