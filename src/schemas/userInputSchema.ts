
import z from "zod";
export const UserInputSchema = z.object({
    prompt: z.string().min(1),
    options: z.optional(
        z.object({
            model: z.optional(z.string().min(1)),
        })
    ),
});

export interface UserInput extends z.infer<typeof UserInputSchema> { }