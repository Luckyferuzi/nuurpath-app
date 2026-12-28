const express = require('express');
const router = express.Router();
const prisma = require('../db');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/adminAuth');
const {
    isNonEmptyString,
    sendValidationError,
    toTrimmedString,
} = require('../utils/validation');
const {
    mergeSiteConfig,
    parseStoredSiteConfig,
} = require('../utils/siteConfig');

const ALLOWED_CONTENT_TYPES = ['privacy', 'terms'];
const SITE_CONFIG_KEY = 'site-config';

function emitSiteConfigUpdated(app) {
    const io = app && typeof app.get === 'function' ? app.get('io') : null;
    if (io) {
        io.emit('public_content_updated', { resource: 'site-config' });
    }
}

// @route   GET api/content/site-config
// @desc    Get public site configuration merged with defaults
// @access  Public
router.get('/site-config', async (req, res) => {
    try {
        const result = await prisma.siteContent.findUnique({
            where: { key: SITE_CONFIG_KEY },
        });

        return res.json(parseStoredSiteConfig(result?.content));
    } catch (err) {
        console.error(err.message);
        return res.json(parseStoredSiteConfig(null));
    }
});

// @route   PUT/POST api/content/site-config
// @desc    Update public site configuration
// @access  Private (Admin only)
async function handleUpdateSiteConfig(req, res) {
    try {
        const existingRecord = await prisma.siteContent.findUnique({
            where: { key: SITE_CONFIG_KEY },
        });
        const currentConfig = parseStoredSiteConfig(existingRecord?.content);
        const incoming = req.body && typeof req.body === 'object' ? req.body : {};

        const merged = mergeSiteConfig({
            brand: { ...currentConfig.brand, ...(incoming.brand || {}) },
            hero: { ...currentConfig.hero, ...(incoming.hero || {}) },
            featuredStrip: { ...currentConfig.featuredStrip, ...(incoming.featuredStrip || {}) },
            about: { ...currentConfig.about, ...(incoming.about || {}) },
        });

        await prisma.siteContent.upsert({
            where: { key: SITE_CONFIG_KEY },
            update: {
                content: JSON.stringify(merged),
                updatedAt: new Date(),
            },
            create: {
                key: SITE_CONFIG_KEY,
                content: JSON.stringify(merged),
            },
        });

        emitSiteConfigUpdated(req.app);
        return res.json(merged);
    } catch (err) {
        console.error('Error saving site config:', err.message);
        return res.status(500).json({ msg: 'Unable to save site configuration right now.' });
    }
}

router.put('/site-config', auth, requireAdmin, handleUpdateSiteConfig);
router.post('/site-config', auth, requireAdmin, handleUpdateSiteConfig);

// @route   GET api/content/:type
// @desc    Get privacy or terms content
// @access  Public
router.get('/:type', async (req, res) => {
    try {
        const { type } = req.params;

        if (!ALLOWED_CONTENT_TYPES.includes(type)) {
            return sendValidationError(res, 'Invalid content type.');
        }

        const result = await prisma.siteContent.findUnique({
            where: { key: type },
        });

        return res.json({
            content: result ? result.content : '',
            updatedAt: result?.updatedAt || null,
        });
    } catch (err) {
        console.error(err.message);
        return res.json({ content: '', updatedAt: null });
    }
});

// @route   POST/PUT api/content/:type
// @desc    Update privacy or terms content
// @access  Private (Admin only)
async function handleUpdateLegalContent(req, res) {
    try {
        const { type } = req.params;
        const { content } = req.body;

        if (!ALLOWED_CONTENT_TYPES.includes(type)) {
            return sendValidationError(res, 'Invalid content type.');
        }

        if (!isNonEmptyString(content)) {
            return sendValidationError(res, 'Content is required.');
        }

        const result = await prisma.siteContent.upsert({
            where: { key: type },
            update: { content: toTrimmedString(content), updatedAt: new Date() },
            create: { key: type, content: toTrimmedString(content) },
        });

        return res.json(result);
    } catch (err) {
        console.error(err.message);
        return res.status(500).send('Server Error');
    }
}

router.post('/:type', auth, requireAdmin, handleUpdateLegalContent);
router.put('/:type', auth, requireAdmin, handleUpdateLegalContent);

module.exports = router;
