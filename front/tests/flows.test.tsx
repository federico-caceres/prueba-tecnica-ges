import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/login-form";
import { AdminRoute } from "@/components/auth/admin-route";
import { ProductForm } from "@/components/products/product-form";
import { ProductActions } from "@/components/products/product-actions";

const mocks = vi.hoisted(() => ({ request: vi.fn(), replace: vi.fn(), push: vi.fn(), signIn: vi.fn(), signOut: vi.fn(), toast: vi.fn(), role: { value: "admin" } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace, push: mocks.push, refresh: vi.fn() }) }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: () => ({ session: { accessToken: "token", email: "admin@test.local", role: mocks.role.value }, isLoading: false, signIn: mocks.signIn, signOut: mocks.signOut }) }));
vi.mock("@/components/ui/toast", () => ({ useToast: () => ({ showToast: mocks.toast }) }));
vi.mock("@/lib/api/client", () => ({ apiRequest: mocks.request, FrontendApiError: class extends Error { constructor(public status: number, message: string) { super(message); } } }));

beforeEach(() => { vi.clearAllMocks(); mocks.role.value = "admin"; });

describe("login y permisos", () => {
  it("inicia sesión y redirige al catálogo", async () => {
    mocks.request.mockResolvedValue({ accessToken: "jwt" });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText(/correo/i), "admin@test.local");
    await userEvent.type(screen.getByLabelText(/contraseña/i), "clave");
    await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    await waitFor(() => expect(mocks.signIn).toHaveBeenCalledWith("jwt"));
    expect(mocks.replace).toHaveBeenCalledWith("/products");
  });
  it("muestra el error de credenciales y lo limpia al editar", async () => {
    mocks.request.mockRejectedValue(new Error("Contraseña incorrecta"));
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText(/correo/i), "admin@test.local");
    await userEvent.type(screen.getByLabelText(/contraseña/i), "mal");
    await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByText("Contraseña incorrecta")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/contraseña/i), "x");
    expect(screen.queryByText("Contraseña incorrecta")).not.toBeInTheDocument();
  });
  it("bloquea el acceso de escritura al manager", async () => {
    mocks.role.value = "manager";
    render(<AdminRoute><p>Formulario privado</p></AdminRoute>);
    expect(screen.queryByText("Formulario privado")).not.toBeInTheDocument();
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/products"));
  });
  it("muestra acciones de escritura solo al administrador", () => {
    const { rerender } = render(<ProductActions id="123" name="Producto" />);
    expect(screen.getByRole("link", { name: "Editar Producto" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Eliminar Producto" })).toBeInTheDocument();
    mocks.role.value = "manager";
    rerender(<ProductActions id="123" name="Producto" />);
    expect(screen.queryByRole("link", { name: "Editar Producto" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Eliminar Producto" })).not.toBeInTheDocument();
  });
});

const product = { id: "123", upcCode: "123456789012", upcProvisional: false, upcDescription: "Producto anterior", category: { code: "A", name: "A" }, subcategory: { code: "A1", name: "A1" }, sourceId: null, dateAdded: "2026-01-01T12:00:00Z", updatedDate: "2026-01-01T12:00:00Z", addedBy: null, modifiedBy: null, createdAt: "", updatedAt: "" };
function mockCatalog(available = true) {
  mocks.request.mockImplementation(async (path: string) => {
    if (path === "/api/categories") return [{ code: "A", name: "A" }, { code: "B", name: "B" }];
    if (path.includes("/subcategories")) return path.includes("/A/") ? [{ code: "A1", name: "A1", categoryCode: "A" }] : [{ code: "B1", name: "B1", categoryCode: "B" }];
    if (path.includes("upc-availability")) return { available };
    return {};
  });
}
describe("formulario de productos", () => {
  it("crea un producto y actualiza la selección dependiente", async () => {
    mockCatalog(); render(<ProductForm mode="create" />);
    await userEvent.type(await screen.findByLabelText(/UPC \(12/), "123456789012");
    await screen.findByText("UPC disponible.");
    await userEvent.type(screen.getByLabelText("Descripción"), "Producto nuevo");
    await userEvent.selectOptions(screen.getByLabelText("Categoría"), "A");
    await screen.findByRole("option", { name: "A1" });
    await userEvent.selectOptions(screen.getByLabelText("Subcategoría"), "A1");
    await userEvent.selectOptions(screen.getByLabelText("Categoría"), "B");
    await screen.findByRole("option", { name: "B1" });
    expect(screen.getByLabelText("Subcategoría")).toHaveValue("");
    await userEvent.selectOptions(screen.getByLabelText("Subcategoría"), "B1");
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));
    await waitFor(() => expect(mocks.request).toHaveBeenCalledWith("/api/products", expect.objectContaining({ method: "POST", body: expect.objectContaining({ subCategoryCode: "B1" }) })));
  });
  it("avisa de UPC duplicado y evita guardar", async () => {
    mockCatalog(false); render(<ProductForm mode="create" />);
    await userEvent.type(await screen.findByLabelText(/UPC \(12/), "123456789012");
    expect(await screen.findByText(/UPC ya existe/)).toBeInTheDocument();
    fireEvent.submit(screen.getByRole("button", { name: "Crear producto" }).closest("form")!);
    expect(mocks.request.mock.calls.some((call) => call[1]?.method === "POST")).toBe(false);
  });
  it("edita un producto existente", async () => {
    mockCatalog(); render(<ProductForm mode="edit" product={product} />);
    await screen.findByRole("option", { name: "A1" });
    const description = screen.getByLabelText("Descripción");
    await userEvent.clear(description); await userEvent.type(description, "Actualizado");
    await userEvent.click(screen.getByRole("button", { name: "Actualizar producto" }));
    await waitFor(() => expect(mocks.request).toHaveBeenCalledWith("/api/products/123", expect.objectContaining({ method: "PUT", body: expect.objectContaining({ upcDescription: "Actualizado" }) })));
  });
});
