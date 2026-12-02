export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  createdAt: string;
}

export type NewProduct = Pick<Product, 'name' | 'description' | 'price' | 'imageUrl'>;
