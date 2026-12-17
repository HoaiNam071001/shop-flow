import { it, expect } from 'vitest';

import { createParser } from './parser';
it('buffers split fields, comments, multiline data and CRLF boundaries', () => {
  const input = ':ping\r\n\r\ndata: one\r\n:skip\ndata:two\r\n\r\ndata: three\n\ndata: incomplete';
  for (let i = 0; i <= input.length; i++) {
    const parse = createParser();
    expect([...parse(input.slice(0, i)), ...parse(input.slice(i))]).toEqual(['one\ntwo', 'three']);
  }
});
