import type { AttachmentKind, ChatAttachment } from './types';

const KINDS: readonly AttachmentKind[] = ['image', 'video', 'audio', 'document'];

const asRecord = (value: unknown): Record<string, unknown> | undefined => {
  if (typeof value === 'string') {
    try {
      return asRecord(JSON.parse(value));
    } catch {
      return undefined;
    }
  }
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
};

/** Only an https link ever reaches an href or a src: signed links always are. */
const webUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The file a message carries, such as one the agent sends through File delivery
 * (LET-3251): `metadata` holds its type, signed link, name and MIME type, on the
 * live agentResponse and on the history entry alike (there it may be JSON).
 */
export const extractAttachment = (payload: unknown): ChatAttachment | undefined => {
  const message = asRecord(payload);
  const metadata = asRecord(message?.metadata);
  if (!metadata) return undefined;
  const type = KINDS.find((kind) => kind === metadata.attachmentType);
  const url = webUrl(metadata.attachmentUrl);
  if (!type || !url) return undefined;
  const fallbackName = typeof message?.message === 'string' ? message.message : '';
  const name =
    typeof metadata.attachmentName === 'string' && metadata.attachmentName
      ? metadata.attachmentName
      : fallbackName;
  const mimeType =
    typeof metadata.attachmentMimeType === 'string' ? metadata.attachmentMimeType : undefined;
  return { type, url, name, ...(mimeType ? { mimeType } : {}) };
};

/** A file sent without a caption carries its name as the text: the file already shows it. */
export const visibleText = (text: string, attachment: ChatAttachment | undefined): string =>
  attachment && text === attachment.name ? '' : text;
