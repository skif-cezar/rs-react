import type { Product } from '../types/types';
import rawProducts from './products.json';

export const products: Product[] = rawProducts satisfies Product[];
