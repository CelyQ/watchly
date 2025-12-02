import { env } from "@/env"
import { createAuthClient } from "better-auth/react"
export const { signIn, signUp, useSession } = createAuthClient({
    baseURL: env.NEXT_PUBLIC_APP_URL
})