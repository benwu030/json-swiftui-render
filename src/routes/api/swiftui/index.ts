import { UserInputSchema } from "../../../schemas/userInputSchema.js";
import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";


const plugin: FastifyPluginAsyncZod = async (fastify) => {
    fastify.post(
        '/stream',
        {
            schema: {
                body: UserInputSchema,
            }
        },
        async (request, reply) => {
            const userInput = request.body;
            const stream = await fastify.llmToJsonController.streamJsonToSwiftUI(userInput);
            reply.headers({
                'Content-Type': 'application/jsonstream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            });
            return reply.send(stream);
        }
    )
    fastify.post(
        '/generate',
        {
            schema: {
                body: UserInputSchema,
            }
        },
        async (request, reply) => {
            const userInput = request.body;
            const result = await fastify.llmToJsonController.generateJsonToSwiftUI(userInput);
            return reply.send(result);
        }
    )
}

export default plugin
