import { AdminRoute } from "@/components/auth/admin-route";
import { ProductForm } from "@/components/products/product-form";

export default function NewProductPage() { return <AdminRoute><ProductForm mode="create" /></AdminRoute>; }
