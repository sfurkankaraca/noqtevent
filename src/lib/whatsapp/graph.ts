// Meta WhatsApp Cloud API istemcisi (Graph API). Sunucu tarafı; auth içermez.
// Erişim anahtarı hattın access_token_env alanında adı geçen ortam değişkeninden okunur.

export const GRAPH_VERSION = process.env.WA_GRAPH_VERSION || "v25.0";
const BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

export type LineAuth = { phone_number_id: string; waba_id: string; access_token_env?: string | null };

export class GraphError extends Error {
  constructor(message: string, public status: number, public code?: number) {
    super(message);
  }
}

function tokenFor(line: LineAuth): string {
  const envName = line.access_token_env || "WA_ACCESS_TOKEN";
  const token = process.env[envName];
  if (!token) throw new GraphError(`${envName} ortam değişkeni tanımlı değil.`, 500);
  return token;
}

async function graph<T>(line: LineAuth, path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${tokenFor(line)}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = json?.error ?? {};
    const detail = e.error_user_msg || e.error_data?.details || e.message || `HTTP ${res.status}`;
    throw new GraphError(detail, res.status, e.code);
  }
  return json as T;
}

type SendResult = { messages?: { id: string }[] };

export async function sendText(line: LineAuth, to: string, body: string): Promise<string> {
  const r = await graph<SendResult>(line, `${line.phone_number_id}/messages`, {
    method: "POST",
    body: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { body, preview_url: true },
    },
  });
  const id = r.messages?.[0]?.id;
  if (!id) throw new GraphError("Meta mesaj id'si döndürmedi.", 502);
  return id;
}

export async function sendTemplate(
  line: LineAuth, to: string, name: string, language: string, params: string[]
): Promise<string> {
  const r = await graph<SendResult>(line, `${line.phone_number_id}/messages`, {
    method: "POST",
    body: {
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name,
        language: { code: language },
        ...(params.length
          ? { components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] }
          : {}),
      },
    },
  });
  const id = r.messages?.[0]?.id;
  if (!id) throw new GraphError("Meta mesaj id'si döndürmedi.", 502);
  return id;
}

export async function markRead(line: LineAuth, waMessageId: string): Promise<void> {
  await graph(line, `${line.phone_number_id}/messages`, {
    method: "POST",
    body: { messaging_product: "whatsapp", status: "read", message_id: waMessageId },
  });
}

export async function createMessageTemplate(
  line: LineAuth, payload: Record<string, unknown>
): Promise<{ id: string; status: string; category?: string }> {
  return graph(line, `${line.waba_id}/message_templates`, { method: "POST", body: payload });
}

export type RemoteTemplate = {
  id: string; name: string; language: string; status: string; category: string; rejected_reason?: string;
  components?: { type: string; text?: string }[];
};

export async function listMessageTemplates(line: LineAuth): Promise<RemoteTemplate[]> {
  const all: RemoteTemplate[] = [];
  let path: string | null =
    `${line.waba_id}/message_templates?fields=id,name,language,status,category,rejected_reason,components&limit=100`;
  while (path) {
    const r: { data?: RemoteTemplate[]; paging?: { next?: string } } = await graph(line, path);
    all.push(...(r.data ?? []));
    path = r.paging?.next ? r.paging.next.replace(/^https:\/\/graph\.facebook\.com\/v[\d.]+\//, "") : null;
  }
  return all;
}

export type RemotePhoneNumber = {
  id: string; display_phone_number: string; verified_name: string;
  quality_rating?: string; platform_type?: string; status?: string;
};

export async function listPhoneNumbers(line: Pick<LineAuth, "waba_id" | "access_token_env">): Promise<RemotePhoneNumber[]> {
  const r = await graph<{ data?: RemotePhoneNumber[] }>(
    { ...line, phone_number_id: "" },
    `${line.waba_id}/phone_numbers?fields=id,display_phone_number,verified_name,quality_rating,platform_type,status`
  );
  return r.data ?? [];
}
