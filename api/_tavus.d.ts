type Env = Record<string, string | undefined>
type Result = { status: number; body: Record<string, unknown> }
export function tavusReady(env: Env): boolean
export function createConversation(env: Env, input?: { name?: unknown; role?: unknown; company?: unknown }): Promise<Result>
export function endConversation(env: Env, id: string | null | undefined): Promise<Result>
