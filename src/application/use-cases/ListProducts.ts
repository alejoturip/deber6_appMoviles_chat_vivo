import { Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ProductRepository } from '../../domain/repositories/ProductRepository';

// Cliente: ve todo el catálogo. Vendedor: solo sus productos.
export class ListProducts {
  constructor(private readonly products: ProductRepository) {}

  execute(user: User): Promise<Product[]> {
    return user.role === 'seller' ? this.products.listBySeller(user.id) : this.products.list();
  }
}
