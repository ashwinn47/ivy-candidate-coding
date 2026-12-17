export declare const STYLES: Record<string, string>
export declare const avatarKey: () => string | undefined
export declare function makeAvatar(key: string, image: unknown, style: unknown, model?: string): Promise<{ image?: string; status?: number; error?: string }>
