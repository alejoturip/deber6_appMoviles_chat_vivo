import { NewProduct, Product } from '../entities/Product';
import { User } from '../entities/User';

export interface ProductRepository {
  list(): Promise<Product[]>;
  listBySeller(sellerId: string): Promise<Product[]>;
  create(seller: User, data: NewProduct): Promise<Product>;
}
