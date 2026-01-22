import { FastifyPluginAsyncTypebox, Type } from "@fastify/type-provider-typebox";
import fastify from "fastify";


const plugin: FastifyPluginAsyncTypebox = async (fastify) => {
    fastify.get(
        '/',
        {
            schema: {
                response: {
                    200: Type.Object({
                        message: Type.String()
                    })
                }
            }
        },
        async function () {
            return { message: 'Welcome to the official fastify demo!' }
        }
    )
}

export default plugin
