import { DomainError } from '../../domain/errors';
import { User } from '../../domain/entities/User';
import { ImageStorage, LocalImage } from '../../domain/repositories/ImageStorage';
import { base64ToBytes, extensionFor } from '../shared/base64';
import { supabase } from './client';

const BUCKET = 'product-images';

export class SupabaseImageStorage implements ImageStorage {
  async uploadProductImage(owner: User, image: LocalImage): Promise<string> {
    // La política de Storage exige que la ruta empiece con el id del vendedor.
    const path = `${owner.id}/${Date.now()}.${extensionFor(image.mimeType)}`;
    const body = image.base64 ? base64ToBytes(image.base64) : await (await fetch(image.uri)).arrayBuffer();

    const { error } = await supabase.storage.from(BUCKET).upload(path, body, {
      contentType: image.mimeType,
      upsert: false,
    });
    if (error) throw new DomainError(`No se pudo subir la foto: ${error.message}`);

    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }
}
