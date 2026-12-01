import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { extractAttachment, visibleText } from '../src/attachments.ts';

// LET-3251 (LOG-103): the widget showed the files the agent sent as their name only.
const fileMessage = (metadata: Record<string, unknown>) => ({
  id: 'm1',
  type: 'ai',
  message: 'Catalogo QA.pdf',
  metadata,
});

describe('extractAttachment', () => {
  it('reads a file the agent sent, as the live agentResponse carries it', () => {
    const attachment = extractAttachment(
      fileMessage({
        attachmentType: 'document',
        attachmentUrl: 'https://files.lety.ai/signed/catalogo.pdf',
        attachmentName: 'Catalogo QA.pdf',
        attachmentMimeType: 'application/pdf',
      }),
    );
    assert.deepEqual(attachment, {
      type: 'document',
      url: 'https://files.lety.ai/signed/catalogo.pdf',
      name: 'Catalogo QA.pdf',
      mimeType: 'application/pdf',
    });
  });

  it('reads the history entry too, whose metadata may come as JSON', () => {
    const attachment = extractAttachment(
      fileMessage({
        attachmentPrivate: true,
        attachmentKey: 'key',
        attachmentType: 'video',
        attachmentUrl: 'https://files.lety.ai/signed/video.mp4',
        attachmentName: 'Video corto QA.mp4',
        attachmentMimeType: 'video/mp4',
      }),
    );
    assert.equal(attachment?.type, 'video');

    const fromJson = extractAttachment({
      type: 'ai',
      message: '1.png',
      metadata: JSON.stringify({
        attachmentType: 'image',
        attachmentUrl: 'https://files.lety.ai/signed/1.png',
        attachmentName: '1.png',
        attachmentMimeType: 'image/png',
      }),
    });
    assert.equal(fromJson?.type, 'image');
    assert.equal(fromJson?.url, 'https://files.lety.ai/signed/1.png');
  });

  it('ignores a plain text reply', () => {
    assert.equal(extractAttachment(fileMessage({ attachmentType: 'text' })), undefined);
    assert.equal(extractAttachment({ type: 'ai', message: 'Hola' }), undefined);
    assert.equal(extractAttachment('Hola'), undefined);
  });

  // The link goes into an href and a src: only a web link is ever rendered.
  it('ignores a file whose link is not http(s), or missing', () => {
    assert.equal(
      extractAttachment(
        fileMessage({ attachmentType: 'document', attachmentUrl: 'javascript:alert(1)' }),
      ),
      undefined,
    );
    assert.equal(extractAttachment(fileMessage({ attachmentType: 'image' })), undefined);
  });

  // Signed links are always https; an http one would be mixed content in the https iframe.
  it('ignores a plain http link', () => {
    assert.equal(
      extractAttachment(
        fileMessage({ attachmentType: 'image', attachmentUrl: 'http://files.lety.ai/1.png' }),
      ),
      undefined,
    );
  });

  it('names the file after the message when the metadata has no name', () => {
    const attachment = extractAttachment(
      fileMessage({ attachmentType: 'document', attachmentUrl: 'https://x.test/a.pdf' }),
    );
    assert.equal(attachment?.name, 'Catalogo QA.pdf');
  });
});

describe('visibleText', () => {
  it('hides the text that only repeats the file name', () => {
    const attachment = { type: 'image' as const, url: 'https://x.test/1.png', name: '1.png' };
    assert.equal(visibleText('1.png', attachment), '');
    assert.equal(visibleText('Here it is', attachment), 'Here it is');
    assert.equal(visibleText('Hola', undefined), 'Hola');
  });
});
