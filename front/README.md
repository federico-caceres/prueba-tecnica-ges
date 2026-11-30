# Frontend del catálogo UPC

Aplicación Next.js para iniciar sesión y consultar el catálogo UPC. Admin puede mantener productos; manager dispone de acceso de solo lectura.

## Configuración local

Desde esta carpeta, copia `.env.example` a `.env` y configura:

```dotenv
BACKEND_URL=http://localhost:3000
JWT_SECRET=el-mismo-secreto-configurado-para-el-backend
```

`.env` está ignorado por Git. `JWT_SECRET` se lee únicamente en el servidor Next.js y no debe llevar prefijo `NEXT_PUBLIC_`.

## Arranque

Arranca primero el backend en el puerto `3000`. En otra terminal, desde `front/`:

```bash
npm install
npm run dev -- --port 3001
```

Frontend: http://localhost:3001. La URL del servicio backend se configura en `BACKEND_URL`.

## Cuentas de demostración

Usa las cuentas admin y manager configuradas en el backend local o en sus datos de inicialización. Las contraseñas se administran en el backend; no se incluyen en este repositorio.

Consulta [la guía de aceptación y configuración](../ia/specs/003-frontend-catalogo/quickstart.md) para los recorridos manuales.
