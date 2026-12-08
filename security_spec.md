# Security Specification & Red Team Audit — VerdeCiclo

## 1. Data Invariants
1. Solo un usuario autenticado con correo verificado y privilegio de Administrador (`jarithnunez1@gmail.com` o presente en `/admins/{uid}`) puede crear, modificar o eliminar `recolectores`, `empresas_afiliadas`, `tipos_material` y `allowed_collectors`.
2. Un recolector registrado (cuyo correo verificado existe en `/allowed_collectors/{email}`) únicamente puede leer su propio perfil en `/recolectores` (donde `correo == request.auth.token.email.lower()`), leer catálogos operativos (`empresas_afiliadas`, `tipos_material`) y listar/crear sus propias `recolecciones` donde `recolectorCorreo == request.auth.token.email.lower()` y `createdByUid == request.auth.uid`.
3. Toda `recoleccion` creada debe referenciar un `recolectorId` existente en `/recolectores`, una `empresaId` existente en `/empresas_afiliadas` y un `materialId` existente en `/tipos_material`, con `cantidadKg > 0` y fecha `YYYY-MM-DD`.
4. Campos inmutables (`adminUid`, `createdAt`, `createdByUid`) y marcas temporales (`request.time`) se validan estrictamente en reglas.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: Intentar leer o crear en `/recolectores` sin `request.auth` -> `PERMISSION_DENIED`.
2. **Self-escalation to Admin**: Usuario común intenta escribir `/admins/{uid}` -> `PERMISSION_DENIED`.
3. **Email spoofing without verification**: Token con `email: "jarithnunez1@gmail.com"` pero `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow field injection on Recolector**: Payload válido de recolector + campo fantasma `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Path ID poisoning**: Crear `/empresas_afiliadas/../../etc/passwd` o ID > 128 chars -> `PERMISSION_DENIED`.
6. **Non-admin creating Empresa Afiliada**: Recolector intenta `create` en `/empresas_afiliadas/{id}` -> `PERMISSION_DENIED`.
7. **PII Blanket Read on Recolectores**: Recolector A intenta leer documento de Recolector B en `/recolectores/{idB}` -> `PERMISSION_DENIED`.
8. **Query Trust Bypass**: Usuario intenta `list` en `/recolecciones` sin filtrar por su correo o siendo extraño -> `PERMISSION_DENIED`.
9. **Client-spoofed timestamp**: Admin intenta crear empresa con `createdAt` distinto a `request.time` -> `PERMISSION_DENIED`.
10. **Immutable field tampering on update**: Admin intenta cambiar `adminUid` o `createdAt` al actualizar un recolector -> `PERMISSION_DENIED`.
11. **Orphan Recoleccion**: Recolector intenta crear recolección con `empresaId: "nonexistent"` -> `PERMISSION_DENIED`.
12. **Invalid quantity / target bounds**: Intentar crear recolección con `cantidadKg: -5` o material con `porcentajeMeta: 150` -> `PERMISSION_DENIED`.
