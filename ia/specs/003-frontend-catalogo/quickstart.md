# Inicio y validación manual: Frontend del catálogo UPC

Esta guía recorre los flujos de `spec.md` con los servicios backend ya preparados. No sustituye la documentación de instalación del backend.

## Prerrequisitos

- Node.js 20 o 22 y npm.
- PostgreSQL iniciado y backend NestJS preparado según [back/README.md](../../../back/README.md).
- Migraciones y catálogo cargados en el backend; cuentas existentes:
  - `admin@prueba.local` / `Admin123!` (admin)
  - `manager@prueba.local` / `Manager123!` (manager)

## Configuración local

Desde la raíz, iniciar la API en una terminal:

```powershell
cd back
npm install
npm run start:dev
```

Desde `front/`, crear el archivo local `front/.env` (ignorado por Git) a partir del ejemplo y completar el valor del secreto local de demostración:

```powershell
Copy-Item .env.example .env
```

Variables esperadas en `front/.env`:

```dotenv
BACKEND_URL=http://localhost:3000
JWT_SECRET=cambia-este-secreto
```

El valor de `JWT_SECRET` debe coincidir exactamente con el que se envía al autenticar y se usa en cada petición protegida. El backend de este ejercicio firma con el valor recibido en `X-Jwt-Secret`; no sustituye la cabecera por su variable local como fallback. Este mecanismo es únicamente para la prueba.

Iniciar el Front:

```powershell
cd front
npm install
npm run dev -- --port 3001
```

Abrir `http://localhost:3001` para el Front; `BACKEND_URL` apunta a la API en `http://localhost:3000`, cuya documentación queda en `http://localhost:3000/docs`.

> Nota: Next.js carga `.env*` desde la raíz de `front/`; el archivo local no debe versionarse. Las rutas de servidor leen el secreto para adjuntarlo upstream y el navegador no debe recibirlo.

## Recorridos de aceptación

1. **Login admin**: iniciar con admin; comprobar llegada al catálogo, rol admin y controles de alta/edición/eliminación.
2. **Login manager**: cerrar sesión, iniciar como manager; comprobar listado y detalle, sin controles de escritura.
3. **Sesión**: recargar una vista privada y comprobar continuidad; cerrar sesión y volver a una ruta privada para verificar la redirección al login.
4. **Consulta**: abrir listado y detalle; comprobar que el listado muestra cinco registros por defecto, permite elegir 5/10/25/50 y navegar; inspeccionar UPC con ceros iniciales, categoría, subcategoría, fechas y marca provisional si aplica.
5. **Alta**: como admin, crear con datos válidos; elegir una categoría y comprobar que solo aparecen sus subcategorías; cambiar categoría y verificar que la subcategoría se limpia. La fecha de actualización de origen se completa automáticamente y no se edita en el formulario; verificar el toast de confirmación al guardar.
6. **Validación/conflicto**: intentar enviar datos requeridos incompletos, UPC con formato inválido y UPC duplicado; comprobar errores entendibles y valores del formulario conservados.
7. **Edición/borrado**: editar un registro; eliminar otro tras confirmar; comprobar listado actualizado. El navegador debe usar `DELETE /products/:id` internamente.
8. **Fallos**: detener temporalmente backend, probar una consulta y escritura, restaurarlo y reintentar; comprobar mensaje y estado de recuperación.
9. **Responsive/accesibilidad**: repetir login, consulta y formulario con ancho móvil y escritorio; recorrer campos y acciones con teclado y comprobar foco y etiquetas.

## Verificaciones automatizadas existentes

Desde `front/`, ejecutar al cerrar la implementación:

```powershell
npm run lint
npm run build
npm run test:utc
```

La base Front actual no declara suite automatizada de componentes o navegador. Las pruebas de API y backend se ejecutan desde `back/` según su README; la matriz manual anterior cubre los criterios visibles del usuario.
