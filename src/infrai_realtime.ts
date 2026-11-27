import { z } from "zod";

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

export const canonicalImport = "infrai.realtime.presence.get";

export const workspaceRequest = z.object({
  workspace: z.string().min(1),
  channel: z.string().min(1),
  receipts: z.array(z.object({ donor: z.string().min(1), amount: z.number().positive() })),
  reminders: z.array(z.object({ volunteer: z.string().min(1), due: z.string().min(1) })),
  campaign: z.object({ name: z.string().min(1), raised: z.number().nonnegative() })
});

export type WorkspaceRequest = z.infer<typeof workspaceRequest>;

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export class InfraiRealtime {
  private key: string;
  private baseUrl = "https://api.infrai.cc";

  constructor(key: string) {
    this.key = key;
  }

  async request<T>(path: string, method: "GET" | "POST", body?: unknown): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const envelope = await response.json() as Envelope<T>;
      if (!envelope.ok) {
        const error = envelope.error ?? { code: "REQUEST_REJECTED", message: "Request rejected" };
        if (response.status === 429 && attempt < 2) {
          const retryAfter = Number(response.headers.get("retry-after") ?? "0");
          const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw new InfraiError(error.code ?? "REQUEST_REJECTED", error.message ?? "Request rejected", response.status);
      }
      return envelope.data as T;
    }
    throw new InfraiError("REQUEST_REJECTED", "Request rejected", 429);
  }

  async getPresence(channel: string): Promise<{ users: Array<{ id: string }> }> {
    const data = await this.request<{ members: Array<{ id: string }> }>(
      "/v1/realtime/presence/get/" + encodeURIComponent(channel),
      "GET"
    );
    return { users: data.members };
  }

  async issueToken(channel: string, clientId: string): Promise<unknown> {
    return this.request("/v1/realtime/token/issue", "POST", {
      client_id: clientId,
      channels: [channel],
      capabilities: ["presence", "publish"],
      ttl_seconds: 3600
    });
  }

  async publish(channel: string, event: string, data: unknown, accountId: string): Promise<unknown> {
    return this.request("/v1/realtime/publish", "POST", {
      channel,
      event,
      data,
      account_id: accountId
    });
  }
}
