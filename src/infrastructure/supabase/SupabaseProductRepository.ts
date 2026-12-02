import { DomainError } from '../../domain/errors';
import { NewProduct, Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ProductRepository } from '../../domain/repositories/ProductRepository';
import { supabase } from './client';
import { ProductRow, toProduct } from './mappers';

export class SupabaseProductRepository implements ProductRepository {
  async list(): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
      .returns<ProductRow[]>();
    if (error) throw new DomainError(error.message);
    return (data ?? []).map(toProduct);
  }

  async listBySeller(sellerId: string): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false })
      .returns<ProductRow[]>();
    if (error) throw new DomainError(error.message);
    return (data ?? []).map(toProduct);
  }

  async create(seller: User, data: NewProduct): Promise<Product> {
    const { data: row, error } = await supabase
      .from('products')
      .insert({
        seller_id: seller.id,
        seller_name: seller.name,
        name: data.name,
        description: data.description,
        price: data.price,
        image_url: data.imageUrl,
      })
      .select('*')
      .single<ProductRow>();
    if (error || !row) throw new DomainError(error?.message ?? 'No se pudo crear el producto.');
    return toProduct(row);
  }
}
