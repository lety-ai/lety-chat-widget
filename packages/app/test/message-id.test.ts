import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { messageIdOf } from '../src/message-id.ts';

// LET-3251: the history comes again on every reconnect. With a new id each time,
// every file was rebuilt: a playing video stopped and every image downloaded again.
describe('messageIdOf', () => {
  const fresh = () => 'generated';

  it("keeps the backend's own id, so a message is the same one after a reconnect", () => {
    assert.equal(messageIdOf({ id: 'msg-1', message: 'Hola' }, new Set(), fresh), 'msg-1');
  });

  it('makes one up when the payload has no usable id', () => {
    assert.equal(messageIdOf({ message: 'Hola' }, new Set(), fresh), 'generated');
    assert.equal(messageIdOf({ id: '', message: 'Hola' }, new Set(), fresh), 'generated');
    assert.equal(messageIdOf({ id: 42, message: 'Hola' }, new Set(), fresh), 'generated');
    assert.equal(messageIdOf('Hola', new Set(), fresh), 'generated');
  });

  // Two messages must never share a file node: the second would steal it from the first.
  it('makes one up when the id is already taken', () => {
    assert.equal(messageIdOf({ id: 'msg-1' }, new Set(['msg-1']), fresh), 'generated');
  });
});
