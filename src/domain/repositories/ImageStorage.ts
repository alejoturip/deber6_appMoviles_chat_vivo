import { User } from '../entities/User';

// Imagen elegida en el teléfono, antes de subirla.
export interface LocalImage {
  uri: string;
  mimeType: string;
  fileName: string;
  size: number;
  base64: string | null;
}

// Puerto para guardar fotos. Devuelve la URL pública que se guarda en el producto.
export interface ImageStorage {
  uploadProductImage(owner: User, image: LocalImage): Promise<string>;
}
