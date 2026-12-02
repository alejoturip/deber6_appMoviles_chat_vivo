import { AuthError, ValidationError } from '../../domain/errors';
import { NewProduct, Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ProductRepository } from '../../domain/repositories/ProductRepository';

export class CreateProduct {
  constructor(private readonly products: ProductRepository) {}

  async execute(seller: User, data: NewProduct): Promise<Product> {
    if (seller.role !== 'seller') throw new AuthError('Solo un vendedor puede publicar productos.');

    const name = data.name.trim();
    const description = data.description.trim();
    if (name.length < 3) throw new ValidationError('El nombre del producto es muy corto.');
    if (description.length < 10) throw new ValidationError('Agrega una descripción más completa.');
    if (!Number.isFinite(data.price) || data.price <= 0) {
      throw new ValidationError('El precio debe ser mayor que cero.');
    }

    const imageUrl = data.imageUrl?.trim() ? data.imageUrl.trim() : null;
    return this.products.create(seller, { name, description, price: data.price, imageUrl });
  }
}
