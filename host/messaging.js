const HEADER_BYTES = 4;

export function encode(message) {
  const body = Buffer.from(JSON.stringify(message));
  const header = Buffer.alloc(HEADER_BYTES);
  header.writeUInt32LE(body.length);
  return Buffer.concat([header, body]);
}

export function decode(buffer) {
  if (buffer.length < HEADER_BYTES) return null;
  const end = HEADER_BYTES + buffer.readUInt32LE();
  if (buffer.length < end) return null;
  return JSON.parse(buffer.toString('utf8', HEADER_BYTES, end));
}
