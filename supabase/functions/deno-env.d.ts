/** Ambient Deno types for Supabase Edge Functions (IDE only — runtime is Deno on Supabase). */
declare namespace Deno {
  export const env: {
    get(key: string): string | undefined
    set(key: string, value: string): void
    toObject(): Record<string, string>
  }

  export function serve(
    handler: (request: Request) => Response | Promise<Response>,
    options?: {
      port?: number
      hostname?: string
      signal?: AbortSignal
      onListen?: (params: { hostname: string; port: number }) => void
      onError?: (error: unknown) => Response | Promise<Response>
    }
  ): Promise<void>
}
