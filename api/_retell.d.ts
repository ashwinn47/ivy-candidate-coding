type Env = Record<string, string | undefined>
export function retellReady(env: Env): boolean
export function retellProxy(env: Env, method: string, path: string, body: unknown): Promise<{ status: number; text: string }>
export function transcriptStream(env: Env, id: string, signal?: AbortSignal, deps?: { WebSocket?: unknown; base?: string }): ReadableStream<Uint8Array>
export function validCallId(id: string | null | undefined): boolean
