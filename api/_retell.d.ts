type Env = Record<string, string | undefined>
export function retellReady(env: Env): boolean
export function retellProxy(env: Env, method: string, path: string, body: unknown): Promise<{ status: number; text: string }>
