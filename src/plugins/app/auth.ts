import { FastifyReply, FastifyRequest, FastifyInstance } from "fastify";
import fastifyPlugin from "fastify-plugin";

declare module 'fastify' {
    export interface FastifyInstance {
        apiKeyAuth: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    }
}

const apiKeyAuth = (fastify: FastifyInstance) => async (req: FastifyRequest, reply: FastifyReply) => {
    const header = req.headers['x-api-key'];
    const expected = fastify.config.API_KEY_SECRET;

    if (typeof header !== 'string' || !expected || header !== expected) {
        return reply.code(401).send({ error: 'Unauthorized' });
    }
};

export default fastifyPlugin(async (fastify: FastifyInstance) => {
    fastify.decorate('apiKeyAuth', apiKeyAuth(fastify));
});