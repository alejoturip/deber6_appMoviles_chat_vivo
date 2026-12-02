import { AuthError, ValidationError } from '../../domain/errors';
import { User } from '../../domain/entities/User';
import { ImageStorage, LocalImage } from '../../domain/repositories/ImageStorage';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

// El vendedor sube la foto del producto desde la galería y recibe su URL pública.
export class UploadProductImage {
  constructor(private readonly storage: ImageStorage) {}

  async execute(seller: User, image: LocalImage): Promise<string> {
    if (seller.role !== 'seller') throw new AuthError('Solo un vendedor puede subir fotos de productos.');
    if (!ALLOWED.includes(image.mimeType)) throw new ValidationError('La foto debe ser JPG, PNG, WEBP o HEIC.');
    if (image.size > MAX_BYTES) throw new ValidationError('La foto pesa más de 5 MB. Elige otra o recórtala.');
    return this.storage.uploadProductImage(seller, image);
  }
}
