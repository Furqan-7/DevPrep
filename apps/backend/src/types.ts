import { z } from "zod";
import { emailSchema, nameSchema } from "./lib/users";


export const signupSchema = z.object({
    username: nameSchema,
    email: emailSchema,
    password: z.string().min(6).max(200),
});

export const signinSchema = z.object({
    // Kept as typed: accounts from before emails were lower-cased prefer an exact match
    email: z.string().trim().max(254).pipe(z.email()),
    password: z.string().min(6).max(200),
});


export const InterviewSessionSchema = z.object({
    role: z.string(),
    difficulty: z.string(),
    introduction: z.string().optional(),
    // Tailor the questions to the saved resume and/or a target job's description
    useResume: z.boolean().optional(),
    jobDescription: z.string().trim().min(80).max(8000).optional(),
});

export const InterviewQuestions = z.object({
    sessionId: z.string(),
    answer: z.string()
})

export type SignupInput = z.infer<typeof signupSchema>;
export type SigninInput = z.infer<typeof signinSchema>;
export type InterviewSessionInput = z.infer<typeof InterviewSessionSchema>;
export type InterviewQuestionsInput = z.infer<typeof InterviewQuestions>;
