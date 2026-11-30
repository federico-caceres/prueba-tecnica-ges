export interface Product {
  id: string;
  upcCode: string;
  upcProvisional: boolean;
  upcDescription: string;
  category: { code: string; name: string };
  subcategory: { code: string; name: string };
  sourceId: number | null;
  dateAdded: string;
  updatedDate: string;
  addedBy: string | null;
  modifiedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPage {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Category {
  id: string;
  code: string;
  name: string;
}

export interface Subcategory {
  id: string;
  code: string;
  name: string;
  categoryCode: string;
}

export interface ApiErrorBody {
  message?: string | string[];
}
