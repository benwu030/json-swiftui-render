// Require the framework and instantiate it

// ESM
import { fastifyAutoload } from '@fastify/autoload'
import Fastify from 'fastify'
import path from 'node:path'

const fastify = Fastify({
    logger: true
})

fastify.register(fastifyAutoload, {
    dir: path.join(import.meta.dirname, 'plugins/app'),

})
fastify.register(fastifyAutoload, {
    dir: path.join(import.meta.dirname, 'plugins/external'),

})
// This loads all plugins defined in routes
// define your routes in one of these
fastify.register(fastifyAutoload, {
    dir: path.join(import.meta.dirname, 'routes'),
    autoHooks: true,
    cascadeHooks: true,
})
// Run the server!
fastify.listen({ port: 3000 }, function (err, address) {
    if (err) {
        fastify.log.error(err)
        process.exit(1)
    }
    // Server is now listening on ${address}
})