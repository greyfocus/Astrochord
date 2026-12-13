// Vitest 5.1.2's browser.d.ts uses Node's global BufferEncoding without a reference.
// The type is global to the whole app program. It sits in ui because only the
// component tests pull in the vitest/browser types.
type BufferEncoding =
  | 'ascii'
  | 'utf8'
  | 'utf-8'
  | 'utf16le'
  | 'utf-16le'
  | 'ucs2'
  | 'ucs-2'
  | 'base64'
  | 'base64url'
  | 'latin1'
  | 'binary'
  | 'hex';
