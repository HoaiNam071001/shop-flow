import { request, type IncomingHttpHeaders, type IncomingMessage, type Server } from 'node:http';
import { Duplex } from 'node:stream';
import { text } from 'node:stream/consumers';

type HttpResponse = {
  status: number | undefined;
  headers: IncomingHttpHeaders;
  text: string;
};

async function readResponse(response: IncomingMessage): Promise<HttpResponse> {
  return { status: response.statusCode, headers: response.headers, text: await text(response) };
}

function readFromPeer(): void {
  // The peer pushes data when it writes.
}

// Let Node serialize and parse HTTP over streams so tests need no listening socket.
export async function get(server: Server, path: string): Promise<HttpResponse> {
  const client = new Duplex({
    read: readFromPeer,
    write(chunk: Buffer, _encoding, callback) {
      peer.push(chunk);
      callback();
    },
  });
  const peer = new Duplex({
    read: readFromPeer,
    write(chunk: Buffer, _encoding, callback) {
      client.push(chunk);
      callback();
    },
  });
  try {
    server.emit('connection', peer);
    return await new Promise<HttpResponse>((resolve, reject) => {
      const outgoing = request({ path, createConnection: () => client }, (response) => {
        resolve(readResponse(response));
      });
      outgoing.on('error', reject);
      outgoing.end();
    });
  } finally {
    client.destroy();
    peer.destroy();
  }
}
