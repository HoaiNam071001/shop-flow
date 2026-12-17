export function createParser(): (chunk: string) => string[] {
  let line = '',
    cr = false;
  let data: string[] = [];
  return (chunk) => {
    const messages: string[] = [];
    for (const char of chunk) {
      if (char === '\n' && cr) {
        cr = false;
        continue;
      }
      cr = char === '\r';
      if (!cr && char !== '\n') {
        line += char;
        continue;
      }
      if (!line && data.length) {
        messages.push(data.join('\n'));
        data = [];
      }
      if (line === 'data' || line.startsWith('data:')) {
        data.push(line.slice('data:'.length).replace(/^ /, ''));
      }
      line = '';
    }
    return messages;
  };
}
