import type { Outfit, CharacterId } from '../data/content';
import type { Region } from '../data/townMap';

export type Photo = {
  when: number;
  region: Region;
  dog: CharacterId;
  look: Outfit;
  image: Blob;
  festival?: boolean;
};
const session = new Map<number, Photo>();

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('puppy-album', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('photos', { keyPath: 'when' });
    open.onerror = open.onblocked = () => reject(new Error('no album'));
    open.onsuccess = () => resolve(open.result);
  });
}
async function access<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('photos', mode);
      const request = run(tx.objectStore('photos'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function addPhoto(photo: Photo) {
  try {
    await access('readwrite', (store) => store.put(photo));
    return true;
  } catch {
    session.set(photo.when, photo);
    return false;
  }
}
export async function getPhotos() {
  const results = new Map(session);
  try {
    const saved = await access<Photo[]>('readonly', (store) => store.getAll());
    for (const item of saved) if (item.image instanceof Blob) results.set(item.when, item);
  } catch {
    /* Session album remains available without IndexedDB. */
  }
  return [...results.values()].sort((a, b) => b.when - a.when);
}
export async function deletePhoto(when: number) {
  if (session.delete(when)) return true;
  try {
    await access('readwrite', (store) => store.delete(when));
    return true;
  } catch {
    return false;
  }
}
