# Frontend del catálogo UPC

Aplicación Next.js para iniciar sesión y consultar el catálogo UPC. Admin puede mantener productos; manager dispone de acceso de solo lectura.

## Configuración local

Desde esta carpeta, copia `.env.example` a `.env` para la primera instalación:

```bash
cp .env.example .env
```

Si ya tienes un `.env` configurado, omite la copia para conservar tus valores. El archivo contiene:

```dotenv
BACKEND_URL=http://localhost:3000
JWT_SECRET=cambia-este-secreto
```

`.env` está ignorado por Git. `JWT_SECRET` se lee únicamente en el servidor Next.js y no debe llevar prefijo `NEXT_PUBLIC_`.

## Arranque

Arranca primero el backend en el puerto `3000`. En otra terminal, desde `front/`:

```bash
npm ci
npm run dev -- --port 3001
```

Frontend: http://localhost:3001. La URL del servicio backend se configura en `BACKEND_URL`.

## Instalar como aplicación

En un navegador compatible, abre el login y selecciona **Instalar aplicación** cuando aparezca la opción. En iPhone o iPad, abre el sitio en Safari y utiliza **Compartir → Agregar a pantalla de inicio**. La instalación requiere HTTPS, salvo al usar `localhost`; el catálogo necesita conexión a la API para funcionar.

## Cuentas de demostración

Usa las cuentas admin y manager creadas por la carga inicial. Sus credenciales de demostración están en el [README principal](../README.md#3-iniciar-el-front) y en la [guía del backend](../back/README.md#cuentas-de-prueba).

## Formulario de productos

Al completar los 12 dígitos del UPC, el formulario consulta un endpoint de disponibilidad y muestra si el código ya existe. Durante la edición excluye el producto actual de esa comprobación. Si la consulta previa no está disponible, permite enviar el formulario y muestra el resultado de la validación definitiva del backend. Las subcategorías disponibles dependen de la categoría seleccionada. La descripción admite hasta 500 caracteres; el formulario muestra el contador y la API y PostgreSQL aplican el mismo máximo.

La fecha de alta se introduce como hora UTC. El selector no convierte a la zona horaria local del navegador; el formulario conserva la hora indicada y envía una fecha ISO 8601 terminada en `Z`.

## Validación

Desde `front/`:

```bash
npm run lint
npm run build
npm test
npm run test:utc
```

Consulta [la guía de aceptación y configuración](../ia/specs/003-frontend-catalogo/quickstart.md) para los recorridos manuales.

`npm test` ejecuta pruebas de componentes con Vitest: login, permisos, creación y edición de productos, UPC duplicado y selección dependiente. GitHub Actions ejecuta estas comprobaciones y las del backend en cada push y pull request.
