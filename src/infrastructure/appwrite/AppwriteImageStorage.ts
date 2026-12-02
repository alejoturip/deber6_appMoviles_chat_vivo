import { ID, Permission, Role } from 'react-native-appwrite';
import { DomainError } from '../../domain/errors';
import { User } from '../../domain/entities/User';
import { ImageStorage, LocalImage } from '../../domain/repositories/ImageStorage';
import { extensionFor } from '../shared/base64';
import { ids, storage } from './client';

export class AppwriteImageStorage implements ImageStorage {
  async uploadProductImage(owner: User, image: LocalImage): Promise<string> {
    try {
      const file = await storage.createFile({
        bucketId: ids.imagesBucket,
        fileId: ID.unique(),
        file: {
          name: image.fileName || `producto.${extensionFor(image.mimeType)}`,
          type: image.mimeType,
          size: image.size,
          uri: image.uri,
        },
        // El bucket deja leer a cualquiera; borrar solo el dueño.
        permissions: [Permission.delete(Role.user(owner.id))],
      });
      return storage.getFileViewURL(ids.imagesBucket, file.$id).toString();
    } catch (e) {
      throw new DomainError(e instanceof Error ? `No se pudo subir la foto: ${e.message}` : 'No se pudo subir la foto.');
    }
  }
}
