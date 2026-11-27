import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export interface ImageStorage {
  put(key: string, data: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}
/** Approved development provider; no production storage service has been selected. */
export function localImageStorage(root: string): ImageStorage {
  function path(key: string) {
    if (!/^[a-f0-9-]{36}\.(gif|jpg|jpeg|png|bmp)$/.test(key))
      throw new Error('Invalid image storage key.');
    return join(root, key);
  }
  return {
    async put(key, data) {
      await mkdir(root, { recursive: true, mode: 0o700 });
      await writeFile(path(key), data, { flag: 'wx', mode: 0o600 });
    },
    async read(key) {
      return readFile(path(key));
    },
    async remove(key) {
      await unlink(path(key));
    },
  };
}
