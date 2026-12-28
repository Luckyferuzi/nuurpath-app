const request = require('supertest');
const { loadRouterWithMocks } = require('./helpers/routerHarness');

describe('site configuration and content routes', () => {
    test('GET /api/content/site-config returns merged default configuration', async () => {
        const { app, mockPrisma } = loadRouterWithMocks('../../routes/content', '/content');
        mockPrisma.siteContent.findUnique.mockResolvedValue(null);

        const response = await request(app).get('/content/site-config');

        expect(response.status).toBe(200);
        expect(response.body.brand).toBeDefined();
        expect(response.body.brand.name).toBe('NuurPath International Ltd');
        expect(response.body.hero.headline).toBeTruthy();
        expect(Array.isArray(response.body.about.advisors)).toBe(true);
    });

    test('non-admin cannot update /api/content/site-config', async () => {
        const { app, mockPrisma } = loadRouterWithMocks('../../routes/content', '/content');

        const response = await request(app)
            .put('/content/site-config')
            .set('x-test-user-id', '15')
            .set('x-test-user-role', 'manager')
            .send({ hero: { headline: 'Blocked update' } });

        expect(response.status).toBe(403);
        expect(mockPrisma.siteContent.upsert).not.toHaveBeenCalled();
    });

    test('admin can update /api/content/site-config cleanly', async () => {
        const { app, mockPrisma } = loadRouterWithMocks('../../routes/content', '/content');
        mockPrisma.siteContent.findUnique.mockResolvedValue(null);
        mockPrisma.siteContent.upsert.mockResolvedValue({ key: 'site-config', content: '{}' });

        const response = await request(app)
            .put('/content/site-config')
            .set('x-test-user-id', '1')
            .set('x-test-user-role', 'admin')
            .send({
                brand: { email: 'desk@nuurpath.com' },
                hero: { headline: 'Calm Sacred Journeys.' },
            });

        expect(response.status).toBe(200);
        expect(response.body.brand.email).toBe('desk@nuurpath.com');
        expect(response.body.hero.headline).toBe('Calm Sacred Journeys.');
        expect(mockPrisma.siteContent.upsert).toHaveBeenCalled();
    });
});
