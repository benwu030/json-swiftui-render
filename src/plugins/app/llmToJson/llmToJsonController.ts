import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import fastifyPlugin from "fastify-plugin";
import { UserInput } from "../../../schemas/userInputSchema.js";
import { generateText, Output, streamText } from "ai";
import z from "zod";

declare module 'fastify' {
    export interface FastifyInstance {
        llmToJsonController: ReturnType<typeof controller>;
    }
}
type PropSpec = { description: string; required?: boolean };
type ComponentSpec = {
    type: string;
    description: string;
    props?: Record<string, PropSpec>;
    modifiers?: Record<string, string>;
    allowsChildren?: boolean;
};

const DEFAULT_COMPONENTS: ComponentSpec[] = [
    {
        type: 'Text',
        description: 'Displays read-only text',
        props: {
            value: { description: 'Display string', required: true },
            style: { description: 'Styling hint (headline, subheadline, caption)' },
        },
        modifiers: {
            font: 'Font size/weight descriptor',
            foregroundColor: 'Text color token',
            multilineTextAlignment: 'Alignment: leading/center/trailing',
        },
        allowsChildren: false,
    },
    {
        type: 'Button',
        description: 'Tappable control with label content',
        props: {
            label: { description: 'Button label text' },
            role: { description: 'optional role: destructive/cancel' },
        },
        modifiers: {
            buttonStyle: 'Style token (bordered, plain, etc.)',
        },
        allowsChildren: true,
    },
    {
        type: 'VStack',
        description: 'Vertical stack layout',
        props: {
            spacing: { description: 'Spacing between children' },
            alignment: { description: 'leading/center/trailing' },
        },
        modifiers: {
            padding: 'Padding amount or edges',
        },
        allowsChildren: true,
    },
    {
        type: 'HStack',
        description: 'Horizontal stack layout',
        props: {
            spacing: { description: 'Spacing between children' },
            alignment: { description: 'top/center/bottom' },
        },
        modifiers: {
            padding: 'Padding amount or edges',
        },
        allowsChildren: true,
    },
    {
        type: 'Image',
        description: 'Displays an image',
        props: {
            systemName: { description: 'SF Symbol name' },
            name: { description: 'Asset name' },
            resizable: { description: 'Boolean: allow resizing' },
        },
        modifiers: {
            frame: 'Width/height constraints',
            foregroundColor: 'Tint color for SF Symbols',
        },
        allowsChildren: false,
    },
];

const buildComponentLibrarySection = (components: ComponentSpec[]) => {
    const lines = components.map((c) => {
        const props = c.props ? Object.entries(c.props).map(([name, spec]) => `${name}${spec.required ? ' (required)' : ''}: ${spec.description}`).join('; ') : 'none';
        const modifiers = c.modifiers ? Object.entries(c.modifiers).map(([name, desc]) => `${name}: ${desc}`).join('; ') : 'none';
        const children = c.allowsChildren ? 'children allowed' : 'no children';
        return `- ${c.type}: ${c.description}. Props: ${props}. Modifiers: ${modifiers}. Children: ${children}.`;
    });
    return lines.join('\n');
};

const buildSystemPrompt = (components: ComponentSpec[]) => `You are an expert SwiftUI developer. You respond only with JSON that maps directly to SwiftUI components.

Output contract:
- Return a single JSON object with this shape: { "view": Component }
- Component fields: type (string), id (string optional), props (object of simple SwiftUI values), modifiers (array), children (array of Component)
- Use only JSON primitives: string, number, boolean, null, or arrays/objects composed of these primitives
- Do not wrap the JSON in Markdown fences or add commentary

Component library (allowed types and expectations):
${buildComponentLibrarySection(components)}

Conventions:
- type must be one of the listed components
- Place text content in props.value for Text, label/title in props.label for Button, and system images in props.systemName for SF Symbols
- Represent layout/customization as modifiers entries: { "name": "modifierName", "params": { ... } }
- Keep children ordered as they should appear in the view hierarchy
- Keep outputs concise and syntactically valid JSON only

Example (abbreviated):
{ "view": { "type": "VStack", "props": { "spacing": 12 }, "children": [ { "type": "Text", "props": { "value": "Hello" } }, { "type": "Button", "props": { "label": "Tap me" }, "children": [ { "type": "Text", "props": { "value": "Tap" } } ] } ] } }
`;

const systemPromptBuilder = (components: ComponentSpec[]) => buildSystemPrompt(components);
const DEFAULT_MODEL = 'grok-code-fast-1';

// ============ Generic Schema (compatible with most AI models including Grok) ============
// Uses conservative approach: no minLength, minItems, allOf constraints, no z.lazy
// Supports: string, number, boolean, null, object, array, enum, anyOf

const GenericValue = z.union([
    z.string().describe('String value'),
    z.number().describe('Numeric value'),
    z.boolean().describe('Boolean value'),
    z.null().describe('Null value'),
]).describe('Simple value type');

const GenericModifier = z.object({
    name: z.string().describe('Modifier name (e.g., padding, font, foregroundColor)'),
    params: z.record(z.string(), GenericValue).optional().describe('Modifier parameters as key-value pairs'),
}).describe('View modifier with optional parameters');

// Define component with recursion through type inference
interface GenericComponentType {
    type: string;
    id?: string;
    props?: Record<string, any>;
    modifiers?: Array<{ name: string; params?: Record<string, any> }>;
    children?: GenericComponentType[];
}

const GenericComponent: z.ZodType<GenericComponentType> = z.object({
    type: z.string().describe('Component type (e.g., Text, VStack, HStack, Button, Image)'),
    id: z.string().optional().describe('Optional unique component identifier'),
    props: z.record(z.string(), GenericValue).optional().describe('Component properties as key-value pairs'),
    modifiers: z.array(GenericModifier).optional().describe('Array of modifiers to apply'),
    children: z.array(z.any()).optional().describe('Array of child components'),
}).describe('View component');

const GENERIC_SCHEMA = z.object({
    view: GenericComponent.describe('Root view component'),
}).describe('Complete view JSON structure');

// ============ Model-specific schema adapters (if needed in future) ============
type SchemaAdapter = {
    schema: typeof GENERIC_SCHEMA;
    modelPattern?: RegExp;
};

const SCHEMA_ADAPTERS: Record<string, SchemaAdapter> = {
    generic: {
        schema: GENERIC_SCHEMA,

    },
    xai: { schema: GENERIC_SCHEMA, modelPattern: /^grok/ },

};

const selectSchema = (modelName: string): typeof GENERIC_SCHEMA => {
    for (const adapter of Object.values(SCHEMA_ADAPTERS)) {
        if (!adapter.modelPattern || adapter.modelPattern.test(modelName)) {
            return adapter.schema;
        }
    }
    return GENERIC_SCHEMA;
};
const controller = (fastify: FastifyInstance) => {
    const llmProvider = fastify.xai;
    let componentLibrary: ComponentSpec[] = DEFAULT_COMPONENTS;

    const promptFor = () => systemPromptBuilder(componentLibrary);
    const registerComponents = (components: ComponentSpec[]) => {
        componentLibrary = components.length ? components : DEFAULT_COMPONENTS;
    };

    return {
        streamJsonToSwiftUI: async (userInput: UserInput) => {
            const result = streamText({
                model: llmProvider(userInput.options?.model ?? DEFAULT_MODEL),
                system: promptFor(),
                prompt: userInput.prompt,
                temperature: 0.7,
            });
            return result.toUIMessageStreamResponse();
        },
        generateJsonToSwiftUI: async (userInput: UserInput) => {
            const modelName = userInput.options?.model ?? DEFAULT_MODEL;
            const responseSchema = selectSchema(modelName);

            const result = await generateText({
                model: llmProvider(modelName),
                output: Output.object({ schema: responseSchema }),
                system: promptFor(),
                prompt: userInput.prompt,
                temperature: 0.7,
            });
            return result.output;
        },
        registerComponentLibrary: registerComponents,
    }
}

export default fastifyPlugin(async (fastify: FastifyInstance) => {
    fastify.decorate('llmToJsonController', controller(fastify));
}, {
    name: 'llmToJsonController',
    dependencies: ['xai']
});