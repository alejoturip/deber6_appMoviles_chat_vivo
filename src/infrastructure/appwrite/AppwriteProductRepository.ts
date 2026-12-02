import { ID, Permission, Query, Role } from 'react-native-appwrite';
import { DomainError } from '../../domain/errors';
import { NewProduct, Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ProductRepository } from '../../domain/repositories/ProductRepository';
import { databases, ids } from './client';
import { ProductDoc, toProduct } from './mappers';

export class AppwriteProductRepository implements ProductRepository {
  async list(): Promise<Product[]> {
    return this.query([Query.orderDesc('$createdAt'), Query.limit(100)]);
  }

  async listBySeller(sellerId: string): Promise<Product[]> {
    return this.query([Query.equal('sellerId', sellerId), Query.orderDesc('$createdAt'), Query.limit(100)]);
  }

  async create(seller: User, data: NewProduct): Promise<Product> {
    try {
      const doc = await databases.createDocument<ProductDoc>({
        databaseId: ids.database,
        collectionId: ids.products,
        documentId: ID.unique(),
        data: {
          sellerId: seller.id,
          sellerName: seller.name,
          name: data.name,
          description: data.description,
          price: data.price,
          imageUrl: data.imageUrl,
        },
        // Todos los usuarios leen el catálogo (permiso de la colección); editar y borrar, solo el vendedor.
        permissions: [Permission.update(Role.user(seller.id)), Permission.delete(Role.user(seller.id))],
      });
      return toProduct(doc);
    } catch (e) {
      throw new DomainError(e instanceof Error ? e.message : 'No se pudo crear el producto.');
    }
  }

  private async query(queries: string[]): Promise<Product[]> {
    try {
      const res = await databases.listDocuments<ProductDoc>({
        databaseId: ids.database,
        collectionId: ids.products,
        queries,
      });
      return res.documents.map(toProduct);
    } catch (e) {
      throw new DomainError(e instanceof Error ? e.message : 'No se pudieron cargar los productos.');
    }
  }
}
