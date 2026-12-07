EL SÚPER DEL BARRIO — PRIMERA VERSIÓN CON SUPABASE

IMPORTANTE
Esta es una primera versión de trabajo, no una tienda lista para producción.
No se conecta ni modifica el proyecto Doña Loly.

CONFIGURACIÓN
1. Abre config.js con un editor de texto.
2. Sustituye PEGA_AQUI_LA_CLAVE_PUBLISHABLE por la clave publishable del proyecto Supabase el-super-del-barrio.
3. No pongas nunca una clave secret ni service_role en config.js ni en ningún archivo del navegador.
4. Guarda los cambios.

QUÉ INCLUYE
- Catálogo público conectado a las tablas categories y products.
- Filtro de búsqueda y categoría.
- Mayoristas con selector CUP/USD independiente.
- Combos con precios solo en USD.
- Carrito y preparación del mensaje de pedido por WhatsApp (+5351487790).
- Panel admin.html con acceso por correo/contraseña de Supabase Auth.
- Alta de categorías y productos, edición y ocultar/mostrar productos.
- Imagen por URL (todavía no incluye subida de fotos a Storage).

LIMITACIONES IMPORTANTES
- El checkout prepara un mensaje de WhatsApp; no guarda pedidos en las tablas orders/order_items.
- No procesa pagos.
- No se han configurado zonas, tarifas ni condiciones de entrega.
- Las imágenes se introducen mediante un enlace público; Storage no está configurado.
- Antes de publicar, hay que probar inicio de sesión, lectura del catálogo y operaciones del panel.
- Las políticas RLS y permisos de Supabase deben revisarse y probarse. No concedas permisos de escritura a anon.
- La página usa Supabase JS desde un CDN, por lo que necesita conexión a internet.

ARCHIVOS
index.html — tienda
admin.html — panel privado
config.js — URL y clave publishable
store.js — catálogo, carrito y WhatsApp
admin.js — login y gestión de catálogo
styles.css — diseño
