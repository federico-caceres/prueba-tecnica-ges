# Contrato de salud de la API

Este contrato deriva de HU-E2 y FR-004–FR-006 de [spec.md](../spec.md).

## Solicitud

- **Método**: `GET`
- **Ruta**: `/health`
- **Autenticación**: pública; no requiere JWT ni secreto.
- **Uso**: diagnóstico operativo local y healthcheck del servicio API en Compose.

## Respuesta saludable

- **HTTP**: `200`
- **Cuerpo**:

```json
{
  "status": "healthy",
  "checks": {
    "api": "healthy",
    "database": "healthy"
  }
}
```

## Respuesta no saludable

Si la API está ejecutándose pero no puede confirmar la conexión a PostgreSQL:

- **HTTP**: `503`
- **Cuerpo**:

```json
{
  "status": "unhealthy",
  "checks": {
    "api": "healthy",
    "database": "unhealthy"
  }
}
```

No se incluyen mensaje de excepción, URL de conexión, credenciales ni secretos. La respuesta permite distinguir la dependencia fallida sin revelar datos internos.

## Semántica del healthcheck

El servicio API de `back/docker-compose.yml` solicita `http://127.0.0.1:3000/health`. El estado del contenedor depende del resultado HTTP. El servicio espera que `db` esté saludable antes de iniciar la API; si PostgreSQL cae después, el siguiente chequeo HTTP devuelve estado no saludable.

## Compatibilidad

La ruta no altera `/`, endpoints de catálogo, contratos de auth ni permisos de roles. La guía local mantiene disponibles `npm run start:dev` y la llamada por host a `http://localhost:3000/health`.
