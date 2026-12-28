const bcrypt = require('bcryptjs');
const { bootstrapAdminFromEnv } = require('../utils/adminBootstrap');

function createLoggerMock() {
    return {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
    };
}

describe('adminBootstrap utility', () => {
    test('skips quietly when ADMIN_BOOTSTRAP_* vars are omitted or placeholder values', async () => {
        const prisma = { user: { findFirst: jest.fn() } };
        const logger = createLoggerMock();

        const emptyResult = await bootstrapAdminFromEnv({ prisma, logger, envSource: {} });
        const placeholderResult = await bootstrapAdminFromEnv({
            prisma,
            logger,
            envSource: {
                ADMIN_BOOTSTRAP_EMAIL: 'replace-with-email@example.com',
                ADMIN_BOOTSTRAP_PASSWORD: 'replace-with-password',
            },
        });

        expect(emptyResult).toEqual({ skipped: true, reason: 'not_configured' });
        expect(placeholderResult).toEqual({ skipped: true, reason: 'not_configured' });
        expect(prisma.user.findFirst).not.toHaveBeenCalled();
    });

    test('creates verified admin user and optionally deletes other stale admins when ADMIN_BOOTSTRAP_REPLACE=true', async () => {
        const prisma = {
            user: {
                findFirst: jest.fn().mockResolvedValue(null),
                create: jest.fn().mockResolvedValue({ id: 42, email: 'test-admin@example.com', role: 'admin' }),
                update: jest.fn(),
                findMany: jest.fn().mockResolvedValue([{ id: 1, email: 'old-admin@example.com' }]),
                delete: jest.fn().mockResolvedValue({ id: 1 }),
            },
        };
        const logger = createLoggerMock();

        const result = await bootstrapAdminFromEnv({
            prisma,
            logger,
            envSource: {
                ADMIN_BOOTSTRAP_EMAIL: 'Test-Admin@Example.com',
                ADMIN_BOOTSTRAP_PASSWORD: 'temporary-pass-123',
                ADMIN_BOOTSTRAP_NAME: 'Test Admin',
                ADMIN_BOOTSTRAP_REPLACE: 'true',
            },
        });

        expect(result).toEqual({ skipped: false, adminId: 42, replacedAdmins: 1 });
        expect(prisma.user.create).toHaveBeenCalledTimes(1);
        const createdData = prisma.user.create.mock.calls[0][0].data;
        expect(createdData.email).toBe('test-admin@example.com');
        expect(createdData.role).toBe('admin');
        expect(createdData.isVerified).toBe(true);
        expect(await bcrypt.compare('temporary-pass-123', createdData.password)).toBe(true);
        expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    test('revokes stale admin access safely if foreign-key constraints block user deletion', async () => {
        const prisma = {
            user: {
                findFirst: jest.fn().mockResolvedValue({ id: 7, email: 'boss@example.com', role: 'user' }),
                create: jest.fn(),
                update: jest.fn().mockResolvedValue({ id: 7, email: 'boss@example.com', role: 'admin' }),
                findMany: jest.fn().mockResolvedValue([{ id: 2, email: 'old-private@example.com' }]),
                delete: jest.fn().mockRejectedValue(new Error('Foreign key constraint failed')),
            },
        };
        const logger = createLoggerMock();

        const result = await bootstrapAdminFromEnv({
            prisma,
            logger,
            envSource: {
                ADMIN_BOOTSTRAP_EMAIL: 'boss@example.com',
                ADMIN_BOOTSTRAP_PASSWORD: 'secure-password-1',
                ADMIN_BOOTSTRAP_REPLACE: 'true',
            },
        });

        expect(result).toEqual({ skipped: false, adminId: 7, replacedAdmins: 1 });
        expect(prisma.user.update).toHaveBeenNthCalledWith(2, {
            where: { id: 2 },
            data: expect.objectContaining({
                role: 'user',
                password: null,
                isVerified: false,
            }),
        });
    });
});
