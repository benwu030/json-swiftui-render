// Require the framework and instantiate it

// ESM
import { fastifyAutoload } from '@fastify/autoload'
import Fastify from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import path from 'node:path'
const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL;
const logger = isProd
    ? true
    : {
        transport: {
            target: 'pino-pretty',
            options: {
                colorize: true,
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
                singleLine: false,
            }
        }
    };
const fastify = Fastify({
    logger,
})
fastify.log.info(`environment variables: ${JSON.stringify(process.env)}, current directory: ${process.cwd()}`);
fastify.log.info(`Starting server in ${isProd ? 'production' : 'development'} mode`);
// Add schema validator and serializer
fastify.setValidatorCompiler(validatorCompiler);
fastify.setSerializerCompiler(serializerCompiler);

fastify.register(fastifyAutoload, {
    dir: path.join(__dirname, 'plugins/external'),

})
fastify.register(fastifyAutoload, {
    dir: path.join(__dirname, 'plugins/app'),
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
    fastify.log.info(`Server is now listening on ${address} environment variables: ${JSON.stringify(process.env)}, current directory: ${process.cwd()}`);
})