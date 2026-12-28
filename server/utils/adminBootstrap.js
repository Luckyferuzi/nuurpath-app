const bcrypt = require('bcryptjs');
const { ADMIN_ROLE, USER_ROLE } = require('./roles');
const { isValidEmail, toTrimmedString } = require('./validation');

function isConfiguredBootstrapValue(value) {
    const normalized = toTrimmedString(value);
    return Boolean(normalized) && !normalized.startsWith('replace-with-');
}

function isTruthyFlag(value) {
    return ['1', 'true', 'yes', 'on'].includes(String(value || '').trim().toLowerCase());
}

/**
 * Bootstraps or updates the designated admin account from environment variables.
 * Safe for Render Free tier where interactive Shell access is unavailable.
 */
async function bootstrapAdminFromEnv({
    prisma,
    logger = console,
    envSource = process.env,
} = {}) {
    if (!prisma) {
        return { skipped: true, reason: 'missing_prisma' };
    }

    const rawEmail = envSource.ADMIN_BOOTSTRAP_EMAIL;
    const rawPassword = envSource.ADMIN_BOOTSTRAP_PASSWORD;

    if (!isConfiguredBootstrapValue(rawEmail) || !isConfiguredBootstrapValue(rawPassword)) {
        return { skipped: true, reason: 'not_configured' };
    }

    const email = toTrimmedString(rawEmail).toLowerCase();
    const password = String(rawPassword).trim();
    const name = toTrimmedString(envSource.ADMIN_BOOTSTRAP_NAME) || 'NuurPath Admin';
    const replaceOtherAdmins = isTruthyFlag(envSource.ADMIN_BOOTSTRAP_REPLACE);

    if (!isValidEmail(email)) {
        logger.warn('admin_bootstrap_invalid_email', { emailProvided: true });
        return { skipped: true, reason: 'invalid_email' };
    }

    if (password.length < 6) {
        logger.warn('admin_bootstrap_weak_password');
        return { skipped: true, reason: 'weak_password' };
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const existingTarget = await prisma.user.findFirst({
        where: {
            email: {
                equals: email,
                mode: 'insensitive',
            },
        },
        select: { id: true, email: true, role: true },
    });

    const adminUser = existingTarget
        ? await prisma.user.update({
            where: { id: existingTarget.id },
            data: {
                email,
                name,
                password: hashedPassword,
                role: ADMIN_ROLE,
                isVerified: true,
                passwordChangedAt: new Date(),
            },
            select: { id: true, email: true, role: true },
        })
        : await prisma.user.create({
            data: {
                email,
                name,
                password: hashedPassword,
                role: ADMIN_ROLE,
                isVerified: true,
                passwordChangedAt: new Date(),
            },
            select: { id: true, email: true, role: true },
        });

    let replacedAdmins = 0;

    if (replaceOtherAdmins) {
        const otherAdmins = await prisma.user.findMany({
            where: {
                id: { not: adminUser.id },
                role: {
                    equals: ADMIN_ROLE,
                    mode: 'insensitive',
                },
            },
            select: { id: true, email: true },
        });

        for (const staleAdmin of otherAdmins) {
            try {
                await prisma.user.delete({ where: { id: staleAdmin.id } });
                replacedAdmins += 1;
            } catch (_deleteError) {
                // If foreign-key records reference the stale admin, revoke access cleanly instead of crashing boot.
                await prisma.user.update({
                    where: { id: staleAdmin.id },
                    data: {
                        role: USER_ROLE,
                        password: null,
                        isVerified: false,
                        passwordChangedAt: new Date(),
                    },
                });
                replacedAdmins += 1;
            }
        }
    }

    logger.info('admin_bootstrap_applied', {
        adminId: adminUser.id,
        replaceOtherAdmins,
        replacedAdmins,
    });

    return {
        skipped: false,
        adminId: adminUser.id,
        replacedAdmins,
    };
}

module.exports = {
    bootstrapAdminFromEnv,
};
