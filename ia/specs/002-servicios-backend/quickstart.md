# Quickstart de validación: servicios backend

Guía manual para comprobar el contrato de API en entorno local. Ejecutar desde PowerShell; no automatiza cambios al repositorio.

## 1. Preparar PostgreSQL y backend

Desde la raíz del repositorio:

```powershell
Set-Location back
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d db
npm ci
npx prisma migrate deploy
npm run data:sync -- --version v1
```

Iniciar la API en una terminal:

```powershell
npm run start:dev
```

El servicio debe escuchar en `http://localhost:3000` y Swagger estar disponible en `http://localhost:3000/docs`. La importación inicial debe terminar antes de comprobar consultas; parte del trabajo de importación se describe en [la feature de datos](../../001-base-catalogo-datos/quickstart.md).

## 2. Login y consulta

En otra terminal PowerShell:

```powershell
$base = 'http://localhost:3000'
$secret = 'cambia-este-secreto' # valor local de back/.env.example
$headers = @{ 'X-Jwt-Secret' = $secret }
$user = [uri]::EscapeDataString('admin@prueba.local')
$password = [uri]::EscapeDataString('Admin123!')
$login = Invoke-RestMethod -Method Get -Uri "$base/auth/login?username=$user&password=$password" -Headers $headers
$token = $login.accessToken
$readHeaders = @{ 'X-Jwt-Secret' = $secret; Authorization = "Bearer $token" }
$products = @(Invoke-RestMethod -Method Get -Uri "$base/products" -Headers $readHeaders)
$products.Count
```

**Esperado**: login devuelve `accessToken`; listado devuelve productos con `upcCode` de 12 caracteres, descripción, clasificación, auditoría y fechas UTC ISO 8601.

Consulta un producto y las clasificaciones:

```powershell
$productId = $products[0].id
Invoke-RestMethod -Method Get -Uri "$base/products/$productId" -Headers $readHeaders
Invoke-RestMethod -Method Get -Uri "$base/categories" -Headers $readHeaders
$categoryCode = [uri]::EscapeDataString($products[0].category.code)
Invoke-RestMethod -Method Get -Uri "$base/categories/$categoryCode/subcategories" -Headers $readHeaders
```

**Esperado**: detalle con campos del producto y sus relaciones; listas de categorías y subcategorías asociadas.

## 3. Crear, editar y borrar con admin

Usa un UPC de prueba de 12 dígitos que no aparezca en el listado:

```powershell
$category = @(Invoke-RestMethod -Method Get -Uri "$base/categories" -Headers $readHeaders)[0]
$subcategories = @(Invoke-RestMethod -Method Get -Uri "$base/categories/$([uri]::EscapeDataString($category.code))/subcategories" -Headers $readHeaders)
$now = [DateTime]::UtcNow.ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
$payload = @{
  token = $token
  upcCode = '999999999999'
  upcDescription = 'Producto de validación local'
  categoryCode = $category.code
  subCategoryCode = $subcategories[0].code
  dateAdded = $now
  updatedDate = $now
  addedBy = 'admin@prueba.local'
  modifiedBy = 'admin@prueba.local'
}
$created = Invoke-RestMethod -Method Post -Uri "$base/products" -Headers $headers -ContentType 'application/json' -Body ($payload | ConvertTo-Json)
```

**Esperado**: HTTP 201; respuesta con UUID `id`, UPC y datos persistidos. La lista y el detalle deben incluir el producto y conservar `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy`.

Para editar, cambia `upcDescription` y `updatedDate` y envía el payload completo a `PUT /products/$($created.id)` o `PATCH /products/$($created.id)` con el mismo token en el cuerpo. **Esperado**: HTTP 200 y los campos enviados actualizados.

Para eliminar desde un cliente web, usa el método DELETE, que sí admite cuerpo:

```powershell
$deleteBody = @{ token = $token } | ConvertTo-Json
Invoke-RestMethod -Method Delete -Uri "$base/products/$($created.id)" -Headers $headers -ContentType 'application/json' -Body $deleteBody
```

**Esperado**: confirmación y luego 404 al consultar el detalle. La ruta requerida por la prueba `GET /products/:id/delete` también debe estar disponible y aceptar el token en el cuerpo para clientes no navegador; validar esa variante con `curl.exe` o un cliente HTTP que envíe cuerpo en GET.

## 4. Validar rechazos y rol manager

- `GET /products` sin `Authorization`: **401**.
- `GET /products` autenticado devuelve 5 productos por defecto y metadatos `page`, `pageSize`, `total` y `totalPages`; usar `?page=2&pageSize=5` para la página siguiente. `pageSize` admite hasta 100.
- Login con contraseña errónea: **401**, con mensaje diferenciado del usuario inexistente.
- Alta con `upcCode` omitido: **400**, indicando el campo obligatorio.
- Alta con un UPC que ya exista: **409**, sin alterar el producto existente.
- `GET /products/00000000-0000-4000-8000-000000000000`: **404**.
- Repetir login con `manager@prueba.local` / `Manager123!`; intentar el `POST` del ejemplo con el token manager: **403** y sin crear producto.
- Comprobar en `/docs` las rutas, headers, cuerpos, roles, respuestas y códigos de error.

Los errores inesperados incluyen detalle técnico según la consigna; ninguna respuesta o log debe incluir el secreto JWT, contraseñas o tokens.
