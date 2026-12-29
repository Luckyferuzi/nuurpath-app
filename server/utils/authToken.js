const jwt = require('jsonwebtoken');
const env = require('../config/env');

function createAuthPayload(user) {
    return {
        user: {
            id: user.id,
            role: user.role,
            email: user.email,
        },
    };
}

async function signAuthToken(user, expiresIn = '7d') {
    if (!env.JWT_SECRET) {
        throw new Error('Server authentication is not configured');
    }

    return new Promise((resolve, reject) => {
        jwt.sign(
            createAuthPayload(user),
            env.JWT_SECRET,
            { expiresIn },
            (err, token) => {
                if (err) {
                    reject(err);
                    return;
                }

                resolve(token);
            }
        );
    });
}

module.exports = {
    createAuthPayload,
    signAuthToken,
};
