import env from '@fastify/env'
declare module 'fastify' {
    export interface FastifyInstance {
        config: {
            GROK_API_KEY: string;
            API_KEY_SECRET: string;
        };
    }
}
const schema = {
    type: 'object',
    required: ['GROK_API_KEY', 'API_KEY_SECRET'],
    properties: {
        GROK_API_KEY: { type: 'string', default: '' },
        API_KEY_SECRET: { type: 'string', default: 'default_api_key_secret' },
    },
};
export const autoConfig = {
    schema,
}
export default env