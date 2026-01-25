import { createXai } from "@ai-sdk/xai";
import fastify, { FastifyInstance } from "fastify";
import fastifyPlugin from "fastify-plugin";

declare module 'fastify' {
    export interface FastifyInstance {
        xai: ReturnType<typeof createXai>;
    }
}
export default fastifyPlugin(async (fastify: FastifyInstance) => {
    const xai = createXai({ apiKey: fastify.config.GROK_API_KEY });
    fastify.decorate('xai', xai);
}, {
    name: 'xai'
});