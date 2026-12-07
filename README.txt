EL SÚPER DEL BARRIO — PAQUETE ACTUALIZADO

ARCHIVOS
- index.html: catálogo público.
- admin.html: panel privado de administración.
- admin.js: acceso, categorías, productos y carga de fotos a Supabase Storage.
- store.js: catálogo, carrito y preparación del pedido por WhatsApp.
- config.js: URL y clave publishable de Supabase, WhatsApp y bucket.
- styles.css: diseño adaptable a teléfonos.

FOTOS DE PRODUCTOS
Desde el panel de administración, inicia sesión, elige una foto desde el teléfono y guarda el producto. Las fotos se suben al bucket público product-images de Supabase. El límite configurado en esta versión es 5 MB por foto.

REQUISITOS YA PREPARADOS
- Proyecto Supabase: el-super-del-barrio.
- Bucket público: product-images.
- Tabla admin_users con el usuario administrador.
- Las políticas de Storage deben permitir al administrador autenticado subir imágenes.
- No publiques claves secret ni service_role. config.js contiene únicamente la clave publishable.

IMPORTANTE
El pedido se prepara en WhatsApp (+5351487790); esta página no procesa pagos ni guarda pedidos en la base de datos. Las tarifas y zonas de entrega todavía deben definirse. Antes de anunciar la tienda, prueba el inicio de sesión, la carga de una foto y la vista pública desde un teléfono.
