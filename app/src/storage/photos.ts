import { Directory, File, Paths } from 'expo-file-system';

const photosDir = new Directory(Paths.document, 'garments');

/** Copia la foto elegida a la carpeta de la app para que no se pierda. */
export async function persistPhoto(sourceUri: string): Promise<string> {
  photosDir.create({ idempotent: true, intermediates: true });
  const ext = sourceUri.split('.').pop()?.split('?')[0] || 'jpg';
  const dest = new File(photosDir, `${Date.now()}.${ext}`);
  await new File(sourceUri).copy(dest);
  return dest.uri;
}
