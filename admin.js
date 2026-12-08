(() => {
'use strict';
const $=id=>document.getElementById(id);
const db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
const BUCKET=window.PRODUCT_IMAGES_BUCKET||'product-images';
const ORDER_STATUSES=['pendiente','confirmado','preparando','listo','entregado','cancelado'];
let categories=[],products=[],zones=[],profile={},sales=[],reviews=[],celebrations=[],heroPreviewUrl=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n||0))+' CUP';
const msg=(id,text)=>{if($(id))$(id).textContent=text;};
const isAdmin=async()=>{const {data:{user}}=await db.auth.getUser();if(!user)return false;const {data,error}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();return !error&&!!data;};
function setLoggedIn(value){$('login-panel').classList.toggle('hidden',value);$('dashboard').classList.toggle('hidden',!value);}
function notice(text){msg('notice',text);$('notice').classList.add('show');setTimeout(()=>$('notice').classList.remove('show'),3000);}
async function loadCategories(){
 let r=await db.from('categories').select('*').order('name');
 if(r.error){msg('category-msg','No se pudieron cargar las categorías.');return;}
 categories=r.data||[];
 $('product-category').innerHTML='<option value="">Sin categoría</option>'+categories.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');
 $('admin-categories').innerHTML=categories.map(c=>'<div class="admin-row"><b>'+esc(c.name)+'</b><div class="actions"><button type="button" class="quiet cat-edit" data-id="'+esc(c.id)+'">Renombrar</button><button type="button" class="danger cat-delete" data-id="'+esc(c.id)+'">Eliminar</button></div></div>').join('')||'<p class="muted">Todavía no hay categorías.</p>';
}
async function loadProducts(){
 const {data,error}=await db.from('products').select('*').order('created_at',{ascending:false});
 if(error){msg('product-msg','No se pudieron cargar los productos.');return;}
 products=data||[];$('product-count').textContent=products.length+' productos';
 renderProducts();
}
function renderProducts(){
 const term=String($('product-search').value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),filter=$('product-filter').value;
 const rows=products.filter(p=>{
  const text=(p.name+' '+(p.description||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const matches=!term||term.split(/\s+/).every(t=>text.includes(t));
  return matches&&(filter==='all'||(filter==='active'&&p.active)||(filter==='hidden'&&!p.active)||(filter==='featured'&&p.featured));
 });
 $('admin-products').innerHTML=rows.map(p=>'<article class="admin-product">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="" loading="lazy" decoding="async">':'<span class="admin-product-placeholder">🛍️</span>')+'<div class="admin-product-info"><strong>'+esc(p.name)+'</strong><small>'+(p.product_type==='combo'?'Combo familiar':'Al por mayor')+' · '+(p.active?'Visible':'Oculto')+(p.featured?' · Destacado':'')+' · '+(p.stock===null||p.stock===undefined?'Existencias sin control':Number(p.stock)+' en existencia')+'</small><small>'+money(p.price_cup||0)+' · '+money(p.price_usd||0).replace(' CUP',' USD')+'</small></div><div class="actions"><button class="quiet product-edit" data-id="'+esc(p.id)+'" type="button">Editar</button><button class="quiet product-toggle" data-id="'+esc(p.id)+'" data-active="'+String(!!p.active)+'" type="button">'+(p.active?'Ocultar':'Mostrar')+'</button><button class="danger product-delete" data-id="'+esc(p.id)+'" data-name="'+esc(p.name)+'" type="button">Eliminar</button></div></article>').join('')||'<p class="muted">No hay productos que coincidan con el filtro.</p>';
}
function resetProduct(){
 $('product-form').reset();$('product-id').value='';$('product-active').checked=true;$('product-featured').checked=false;$('product-stock').value='';$('product-image-url').value='';$('product-preview').innerHTML='';$('product-msg').textContent='';showPriceFields();
}
function showPriceFields(){
 const combo=$('product-type').value==='combo';
 $('price-cup-wrap').classList.toggle('hidden',combo);$('price-usd-wrap').classList.toggle('hidden',combo);$('combo-price-wrap').classList.toggle('hidden',!combo);
}
function editProduct(p){
 $('product-id').value=p.id;$('product-name').value=p.name;$('product-type').value=p.product_type||'mayorista';$('product-category').value=p.category_id||'';
 $('product-stock').value=p.stock??'';$('price-cup').value=p.price_cup??'';$('price-usd').value=p.price_usd??'';$('combo-price').value=p.price_usd??'';
 $('product-description').value=p.description||'';$('product-image-url').value=p.image_url||'';$('product-active').checked=!!p.active;$('product-featured').checked=!!p.featured;
 $('product-preview').innerHTML=p.image_url?'<img class="preview-image" src="'+esc(p.image_url)+'" alt="Foto actual">':'';
 showPriceFields();$('product-panel').scrollIntoView({behavior:'smooth',block:'start'});
}
async function compressImage(file,maxEdge=1200,quality=.78){
 if(!file||!file.type.startsWith('image/'))throw new Error('Selecciona una imagen válida.');
 if(file.size>12*1024*1024)throw new Error('La imagen original no puede superar 12 MB.');
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,maxEdge/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext('2d',{alpha:false});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
 if(!blob)throw new Error('No se pudo optimizar la imagen en este teléfono.');
 return new File([blob],'imagen-optimizada.webp',{type:'image/webp'});
}
async function uploadImage(file,folder='products'){
 const optimized=await compressImage(file,folder==='hero'?1400:1000,folder==='hero'?.76:.76);
 const path=folder+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,9)+'.webp';
 const {error}=await db.storage.from(BUCKET).upload(path,optimized,{cacheControl:'31536000',upsert:false,contentType:'image/webp'});
 if(error)throw error;
 const {data}=db.storage.from(BUCKET).getPublicUrl(path);
 return data.publicUrl;
}
$('product-form').addEventListener('submit',async e=>{
 e.preventDefault();const button=$('product-form').querySelector('[type="submit"]');button.disabled=true;msg('product-msg','Optimizando y guardando producto…');
 try{
  const type=$('product-type').value,combo=type==='combo',file=$('product-image').files[0];let imageUrl=$('product-image-url').value.trim()||null;
  const old=products.find(p=>String(p.id)===$('product-id').value);if(!imageUrl&&old)imageUrl=old.image_url||null;if(file)imageUrl=await uploadImage(file);
  const stock=$('product-stock').value===''?null:Number($('product-stock').value);
  if(stock!==null&&(!Number.isInteger(stock)||stock<0))throw new Error('Las existencias deben ser un número entero igual o mayor que cero.');
  const payload={name:$('product-name').value.trim(),description:$('product-description').value.trim()||null,category_id:$('product-category').value||null,product_type:type,price_cup:combo?null:($('price-cup').value===''?null:Number($('price-cup').value)),price_usd:combo?($('combo-price').value===''?null:Number($('combo-price').value)):($('price-usd').value===''?null:Number($('price-usd').value)),active:$('product-active').checked,image_url:imageUrl};
  if(stock!==null||old?.stock!==undefined)payload.stock=stock;
  payload.featured=$('product-featured').checked;
  const id=$('product-id').value;const result=id?await db.from('products').update(payload).eq('id',id):await db.from('products').insert(payload);
  if(result.error)throw result.error;
  msg('product-msg','Producto guardado correctamente.');resetProduct();await loadProducts();
 }catch(err){console.error(err);msg('product-msg','No se pudo guardar: '+(err.message||'comprueba la conexión y el almacenamiento.'));}
 finally{button.disabled=false;}
});
$('product-type').addEventListener('change',showPriceFields);
$('product-reset').addEventListener('click',resetProduct);
$('product-search').addEventListener('input',renderProducts);$('product-filter').addEventListener('change',renderProducts);
$('product-image').addEventListener('change',()=>{const f=$('product-image').files[0];if(!f)return;$('product-preview').textContent='Imagen seleccionada: '+f.name+' · se optimizará al guardar.';});
$('admin-products').addEventListener('click',async e=>{
 const edit=e.target.closest('.product-edit'),toggle=e.target.closest('.product-toggle'),del=e.target.closest('.product-delete');
 if(edit){const p=products.find(x=>String(x.id)===edit.dataset.id);if(p)editProduct(p);}
 if(toggle){toggle.disabled=true;const p=products.find(x=>String(x.id)===toggle.dataset.id);if(p){const r=await db.from('products').update({active:!p.active}).eq('id',p.id);msg('product-msg',r.error?'No se pudo cambiar la visibilidad.':'Visibilidad actualizada.');await loadProducts();}}
 if(del){const p=products.find(x=>String(x.id)===del.dataset.id);if(!p||!confirm('¿Eliminar definitivamente «'+p.name+'»?'))return;del.disabled=true;const r=await db.from('products').delete().eq('id',p.id);msg('product-msg',r.error?'No se pudo eliminar; si está vinculado a un pedido anterior, ocúltalo en lugar de borrarlo.':'Producto eliminado.');await loadProducts();}
});
$('category-form').addEventListener('submit',async e=>{
 e.preventDefault();const name=$('category-name').value.trim();const {error}=await db.from('categories').insert({name});
 msg('category-msg',error?'No se pudo crear. Comprueba si ya existe.':'Categoría creada.');if(!error)$('category-name').value='';await loadCategories();
});
$('admin-categories').addEventListener('click',async e=>{
 const edit=e.target.closest('.cat-edit'),del=e.target.closest('.cat-delete');
 if(edit){const c=categories.find(x=>String(x.id)===edit.dataset.id);if(!c)return;const name=prompt('Nuevo nombre:',c.name);if(name===null||!name.trim())return;const r=await db.from('categories').update({name:name.trim()}).eq('id',c.id);msg('category-msg',r.error?'No se pudo renombrar.':'Categoría actualizada.');await loadCategories();}
 if(del){const c=categories.find(x=>String(x.id)===del.dataset.id);if(!c||!confirm('¿Eliminar la categoría «'+c.name+'»? Los productos se conservarán.'))return;const r=await db.from('categories').delete().eq('id',c.id);msg('category-msg',r.error?'No se pudo eliminar.':'Categoría eliminada.');await loadCategories();}
});
async function loadOrders(){
 msg('orders-msg','Cargando pedidos…');
 const {data,error}=await db.from('customer_orders').select('id,order_number,created_at,status,customer_name,customer_phone,recipient_name,recipient_phone,delivery_address,notes,total_cup,total_usd').order('created_at',{ascending:false}).limit(60);
 if(error){$('admin-orders').textContent='No se pudieron cargar los pedidos.';msg('orders-msg','Comprueba los permisos de lectura.');return;}
 const rows=data||[];if(!rows.length){$('admin-orders').textContent='Todavía no hay pedidos recibidos.';msg('orders-msg','');return;}
 const ids=rows.map(x=>x.id);const itemResult=await db.from('customer_order_items').select('order_id,product_name,quantity,currency,subtotal').in('order_id',ids);
 if(itemResult.error){msg('orders-msg','No se pudieron cargar los artículos de los pedidos.');return;}
 const grouped={};(itemResult.data||[]).forEach(x=>(grouped[x.order_id]??=[]).push(x));
 $('admin-orders').innerHTML=rows.map(o=>{
  const lines=(grouped[o.id]||[]).map(x=>'<li>'+esc(x.product_name)+' × '+x.quantity+' — '+esc(x.currency)+' '+Number(x.subtotal).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+'</li>').join('');
  return '<article class="order-card"><div class="order-head"><div><b>'+esc(o.order_number)+'</b><small>'+new Date(o.created_at).toLocaleString('es-CU')+' · '+esc(o.customer_name)+'</small></div><label>Estado<select class="order-status" data-id="'+esc(o.id)+'">'+ORDER_STATUSES.map(s=>'<option value="'+s+'" '+(s===o.status?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div><ul>'+lines+'</ul><div class="order-details"><p><b>Comprador:</b> '+esc(o.customer_name)+' · '+esc(o.customer_phone||'Sin teléfono')+'</p>'+(o.recipient_name?'<p><b>Recibe:</b> '+esc(o.recipient_name)+' · '+esc(o.recipient_phone||'')+'</p>':'')+(o.delivery_address?'<p><b>Dirección:</b> '+esc(o.delivery_address)+'</p>':'')+(o.notes?'<p><b>Notas:</b> '+esc(o.notes)+'</p>':'')+'</div><div class="order-total"><b>Total CUP: '+money(o.total_cup||0)+'</b><b>Total USD: '+money(o.total_usd||0).replace(' CUP',' USD')+'</b></div><button class="danger order-delete" data-id="'+esc(o.id)+'" data-number="'+esc(o.order_number)+'" type="button">Borrar pedido</button></article>';
 }).join('');
 msg('orders-msg',rows.length+' pedido(s) recientes.');
}
$('admin-orders').addEventListener('change',async e=>{
 const select=e.target.closest('.order-status');if(!select)return;select.disabled=true;const {error}=await db.from('customer_orders').update({status:select.value}).eq('id',select.dataset.id);msg('orders-msg',error?'No se pudo actualizar el estado.':'Estado del pedido actualizado.');select.disabled=false;
});
$('admin-orders').addEventListener('click',async e=>{
 const b=e.target.closest('.order-delete');if(!b||!confirm('¿Borrar el pedido '+b.dataset.number+' y sus artículos?'))return;b.disabled=true;
 const items=await db.from('customer_order_items').delete().eq('order_id',b.dataset.id);
 if(items.error){msg('orders-msg','No se pudieron borrar los artículos del pedido.');b.disabled=false;return;}
 const order=await db.from('customer_orders').delete().eq('id',b.dataset.id);
 msg('orders-msg',order.error?'No se pudo borrar el pedido.':'Pedido eliminado.');await loadOrders();
});
async function loadZones(){
 const {data,error}=await db.from('delivery_zones').select('*').order('sort_order').order('name');
 if(error){$('admin-zones').textContent='No se pudieron cargar las zonas.';return;}zones=data||[];
 $('admin-zones').innerHTML=zones.map(z=>'<div class="admin-row"><div><b>'+esc(z.name)+'</b><small>'+money(z.fee,z.currency)+' · '+(z.active?'Activa':'Desactivada')+'</small></div><div class="actions"><button class="quiet zone-edit" data-id="'+esc(z.id)+'" type="button">Editar</button><button class="quiet zone-toggle" data-id="'+esc(z.id)+'" data-active="'+String(!!z.active)+'" type="button">'+(z.active?'Desactivar':'Activar')+'</button><button class="danger zone-delete" data-id="'+esc(z.id)+'" type="button">Eliminar</button></div></div>').join('')||'<p class="muted">Todavía no hay zonas de entrega.</p>';
}
function resetZone(){$('zone-form').reset();$('zone-id').value='';$('zone-fee').value='0';$('zone-active').checked=true;}
$('zone-reset').addEventListener('click',resetZone);
$('zone-form').addEventListener('submit',async e=>{
 e.preventDefault();const id=$('zone-id').value,row={name:$('zone-name').value.trim(),fee:Number($('zone-fee').value),currency:$('zone-currency').value,active:$('zone-active').checked};
 const r=id?await db.from('delivery_zones').update(row).eq('id',id):await db.from('delivery_zones').insert(row);
 msg('zone-msg',r.error?'No se pudo guardar la zona.':'Zona guardada.');if(!r.error)resetZone();await loadZones();
});
$('admin-zones').addEventListener('click',async e=>{
 const edit=e.target.closest('.zone-edit'),toggle=e.target.closest('.zone-toggle'),del=e.target.closest('.zone-delete');
 if(edit){const z=zones.find(x=>String(x.id)===edit.dataset.id);if(!z)return;$('zone-id').value=z.id;$('zone-name').value=z.name;$('zone-fee').value=z.fee;$('zone-currency').value=z.currency;$('zone-active').checked=!!z.active;$('delivery-panel').scrollIntoView({behavior:'smooth'});}
 if(toggle){const z=zones.find(x=>String(x.id)===toggle.dataset.id);if(!z)return;const r=await db.from('delivery_zones').update({active:!z.active}).eq('id',z.id);msg('zone-msg',r.error?'No se pudo cambiar el estado.':'Estado actualizado.');await loadZones();}
 if(del){const z=zones.find(x=>String(x.id)===del.dataset.id);if(!z||!confirm('¿Eliminar la zona '+z.name+'?'))return;const r=await db.from('delivery_zones').delete().eq('id',z.id);msg('zone-msg',r.error?'No se pudo eliminar.':'Zona eliminada.');await loadZones();}
});
async function loadSettings(){
 const {data,error}=await db.from('store_settings').select('setting_value').eq('setting_key','store_profile').maybeSingle();
 if(error){msg('settings-msg','No se pudieron cargar los datos de la tienda.');return;}
 profile=data?.setting_value||{};
 $('setting-name').value=profile.store_name||'El Súper del Barrio';$('setting-tagline').value=profile.tagline||'Tu tienda de confianza';$('setting-whatsapp').value=profile.whatsapp||'5351487790';$('setting-hours').value=profile.hours||'';
 $('setting-announcement').value=profile.announcement||'';$('setting-zones').value=profile.delivery_zones||'';$('setting-delivery-hours').value=profile.delivery_hours||'';
 $('setting-pickup').value=profile.pickup_info||'';$('setting-delivery-info').value=profile.delivery_info||'';
 $('hero-preview').innerHTML=profile.hero_image_url?'<img class="preview-image" src="'+esc(profile.hero_image_url)+'" alt="Portada actual" loading="lazy">':'<span>Se está usando el logotipo de la tienda.</span>';
}
$('settings-form').addEventListener('submit',async e=>{
 e.preventDefault();const next={...profile,store_name:$('setting-name').value.trim(),tagline:$('setting-tagline').value.trim(),whatsapp:$('setting-whatsapp').value.replace(/\D/g,''),hours:$('setting-hours').value.trim(),announcement:$('setting-announcement').value.trim(),delivery_zones:$('setting-zones').value.trim(),delivery_hours:$('setting-delivery-hours').value.trim(),pickup_info:$('setting-pickup').value.trim(),delivery_info:$('setting-delivery-info').value.trim()};
 const {error}=await db.from('store_settings').upsert({setting_key:'store_profile',setting_value:next});if(!error)profile=next;msg('settings-msg',error?'No se pudieron guardar los datos.':'Datos de la tienda guardados.');
});
$('hero-file').addEventListener('change',async()=>{
 const file=$('hero-file').files[0];if(!file)return;if(heroPreviewUrl)URL.revokeObjectURL(heroPreviewUrl);heroPreviewUrl=URL.createObjectURL(file);$('hero-preview').innerHTML='<img class="preview-image" src="'+heroPreviewUrl+'" alt="Vista previa">';
});
$('hero-save').addEventListener('click',async()=>{
 const file=$('hero-file').files[0];if(!file){msg('hero-msg','Selecciona una imagen primero.');return;}
 $('hero-save').disabled=true;msg('hero-msg','Optimizando y subiendo la portada…');
 try{const url=await uploadImage(file,'hero');const next={...profile,hero_image_url:url};const {error}=await db.from('store_settings').upsert({setting_key:'store_profile',setting_value:next});if(error)throw error;profile=next;$('hero-preview').innerHTML='<img class="preview-image" src="'+esc(url)+'" alt="Portada guardada">';$('hero-file').value='';if(heroPreviewUrl)URL.revokeObjectURL(heroPreviewUrl);heroPreviewUrl=null;msg('hero-msg','Portada guardada y optimizada.');}
 catch(err){msg('hero-msg','No se pudo guardar la portada: '+(err.message||'comprueba el almacenamiento.'));}
 finally{$('hero-save').disabled=false;}
});
$('hero-remove').addEventListener('click',async()=>{
 const next={...profile,hero_image_url:null};const {error}=await db.from('store_settings').upsert({setting_key:'store_profile',setting_value:next});if(error){msg('hero-msg','No se pudo quitar la portada.');return;}profile=next;$('hero-preview').textContent='Se está usando el logotipo de la tienda.';$('hero-file').value='';msg('hero-msg','La portada volvió al logotipo.');
});
async function loadReviews(){
 const {data,error}=await db.from('customer_reviews').select('*').order('created_at',{ascending:false}).limit(100);
 if(error){$('admin-reviews').textContent='Activa primero la actualización de funciones adicionales en Supabase.';return;}
 reviews=data||[];$('reviews-pending').textContent=reviews.filter(x=>x.status==='pending').length;$('reviews-approved').textContent=reviews.filter(x=>x.status==='approved').length;
 $('admin-reviews').innerHTML=reviews.map(r=>'<article class="review-admin"><div><strong>'+esc(r.display_name)+' · '+'★'.repeat(Number(r.rating))+'☆'.repeat(5-Number(r.rating))+'</strong><p>'+esc(r.comment)+'</p><small>'+new Date(r.created_at).toLocaleString('es-CU')+' · '+esc(r.status)+'</small></div><div class="actions">'+(r.status!=='approved'?'<button class="primary review-status" data-id="'+esc(r.id)+'" data-status="approved" type="button">Publicar</button>':'<button class="quiet review-status" data-id="'+esc(r.id)+'" data-status="rejected" type="button">Retirar</button>')+(r.status==='pending'?'<button class="danger review-status" data-id="'+esc(r.id)+'" data-status="rejected" type="button">Rechazar</button>':'')+'<button class="danger review-delete" data-id="'+esc(r.id)+'" type="button">Borrar</button></div></article>').join('')||'<p class="muted">Todavía no hay opiniones recibidas.</p>';
}
$('admin-reviews').addEventListener('click',async e=>{
 const b=e.target.closest('.review-status'),del=e.target.closest('.review-delete');
 if(b){b.disabled=true;const {error}=await db.from('customer_reviews').update({status:b.dataset.status}).eq('id',b.dataset.id);notice(error?'No se pudo actualizar la opinión.':b.dataset.status==='approved'?'Opinión publicada.':'Opinión retirada.');await loadReviews();}
 if(del&&confirm('¿Eliminar esta opinión?')){const {error}=await db.from('customer_reviews').delete().eq('id',del.dataset.id);notice(error?'No se pudo borrar la opinión.':'Opinión eliminada.');await loadReviews();}
});
async function loadCelebrations(){
 const {data,error}=await db.from('store_celebrations').select('*').order('sort_order').order('name');
 if(error){$('celebrations-list').textContent='No se pudieron cargar las celebraciones.';return;}celebrations=data||[];
 $('celebrations-list').innerHTML=celebrations.map(c=>'<article class="admin-row"><div><b>'+esc(c.name)+(c.is_active?' · ACTIVA':'')+'</b><small>'+esc(c.celebration_date||'Fecha flexible')+' · '+esc(c.decoration_theme)+(c.message?' · '+esc(c.message):'')+'</small></div><div class="actions"><button class="quiet celebration-toggle" data-id="'+esc(c.id)+'" type="button">'+(c.is_active?'Desactivar':'Activar')+'</button><button class="quiet celebration-edit" data-id="'+esc(c.id)+'" type="button">Editar</button><button class="danger celebration-delete" data-id="'+esc(c.id)+'" type="button">Eliminar</button></div></article>').join('')||'<p class="muted">Todavía no hay campañas ni celebraciones.</p>';
}
function resetCelebration(){$('celebration-form').reset();$('celebration-id').value='';}
$('celebration-reset').addEventListener('click',resetCelebration);
$('celebration-form').addEventListener('submit',async e=>{
 e.preventDefault();const id=$('celebration-id').value,name=$('celebration-name').value.trim();if(name.length<2){msg('celebration-msg','Escribe un nombre de al menos dos caracteres.');return;}
 const record={name,celebration_date:$('celebration-date').value.trim()||null,decoration_theme:$('celebration-theme').value,message:$('celebration-message').value.trim()||null};
 const result=id?await db.from('store_celebrations').update(record).eq('id',id):await db.from('store_celebrations').insert({...record,slug:'custom-'+Date.now(),is_active:false,sort_order:500});
 msg('celebration-msg',result.error?'No se pudo guardar la celebración.':'Celebración guardada.');if(!result.error)resetCelebration();await loadCelebrations();
});
$('celebrations-list').addEventListener('click',async e=>{
 const toggle=e.target.closest('.celebration-toggle'),edit=e.target.closest('.celebration-edit'),del=e.target.closest('.celebration-delete');
 if(toggle){const c=celebrations.find(x=>String(x.id)===toggle.dataset.id);if(!c)return;if(!c.is_active){const off=await db.from('store_celebrations').update({is_active:false}).eq('is_active',true);if(off.error){msg('celebration-msg','No se pudo cambiar la decoración activa.');return;}}const r=await db.from('store_celebrations').update({is_active:!c.is_active}).eq('id',c.id);msg('celebration-msg',r.error?'No se pudo actualizar.':'Decoración actualizada.');await loadCelebrations();}
 if(edit){const c=celebrations.find(x=>String(x.id)===edit.dataset.id);if(!c)return;$('celebration-id').value=c.id;$('celebration-name').value=c.name;$('celebration-date').value=c.celebration_date||'';$('celebration-theme').value=c.decoration_theme;$('celebration-message').value=c.message||'';$('celebrations-panel').scrollIntoView({behavior:'smooth'});}
 if(del){const c=celebrations.find(x=>String(x.id)===del.dataset.id);if(!c||!confirm('¿Eliminar '+c.name+'?'))return;const r=await db.from('store_celebrations').delete().eq('id',c.id);msg('celebration-msg',r.error?'No se pudo eliminar.':'Celebración eliminada.');await loadCelebrations();}
});
async function loadSales(){
 const {data,error}=await db.from('sales_records').select('*').order('created_at',{ascending:false}).limit(30);
 if(error){$('sales-list').textContent='El registro de ventas estará disponible después de aplicar la actualización de Supabase.';return;}
 sales=data||[];$('sales-list').innerHTML=sales.map(s=>'<div class="admin-row"><div><b>'+money(s.amount_cup)+'</b><small>'+new Date(s.created_at).toLocaleString('es-CU')+' · '+esc(s.status)+(s.note?' · '+esc(s.note):'')+'</small></div><button class="danger sale-delete" data-id="'+esc(s.id)+'" type="button">Borrar</button></div>').join('')||'<p class="muted">Todavía no hay ventas anotadas.</p>';
}
$('sale-form').addEventListener('submit',async e=>{
 e.preventDefault();const amount=Number($('sale-amount').value);if(!Number.isFinite(amount)||amount<0){msg('sales-msg','Escribe un importe válido.');return;}
 const {error}=await db.from('sales_records').insert({amount_cup:amount,status:$('sale-status').value,note:$('sale-note').value.trim()});
 msg('sales-msg',error?'No se pudo registrar la venta.':'Venta anotada correctamente.');if(!error){$('sale-form').reset();await loadSales();await loadAnalytics();}
});
$('sales-list').addEventListener('click',async e=>{
 const b=e.target.closest('.sale-delete');if(!b||!confirm('¿Eliminar este registro de venta?'))return;const {error}=await db.from('sales_records').delete().eq('id',b.dataset.id);msg('sales-msg',error?'No se pudo borrar.':'Registro eliminado.');await loadSales();await loadAnalytics();
});
async function loadAnalytics(){
 const days=Number($('analytics-range').value||30),since=new Date(Date.now()-days*86400000).toISOString();
 const [ev,sa,ord]=await Promise.all([
  db.from('site_events').select('event_type,product_id,created_at').gte('created_at',since).limit(3000),
  db.from('sales_records').select('amount_cup,status,created_at').gte('created_at',since).limit(1000),
  db.from('customer_orders').select('id,created_at',{count:'exact',head:true}).gte('created_at',since)
 ]);
 if(ev.error){msg('analytics-msg','Las estadísticas se activarán al ejecutar la actualización de funciones adicionales en Supabase.');return;}
 const events=ev.data||[],salesRows=sa.data||[];
 $('stat-visits').textContent=events.filter(x=>x.event_type==='page_view').length;
 $('stat-products').textContent=events.filter(x=>x.event_type==='product_view').length;
 $('stat-whatsapp').textContent=events.filter(x=>x.event_type==='whatsapp_click').length;
 $('stat-orders').textContent=ord.error?'—':String(ord.count??0);
 const salesTotal=salesRows.filter(x=>['confirmed','delivered'].includes(x.status)).reduce((sum,x)=>sum+Number(x.amount_cup||0),0);
 $('stat-sales').textContent=money(salesTotal);
 const counts={};events.filter(x=>x.event_type==='product_view'&&x.product_id).forEach(x=>counts[x.product_id]=(counts[x.product_id]||0)+1);
 const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
 $('top-products').innerHTML=top.length?top.map(([id,n])=>{const p=products.find(x=>String(x.id)===String(id));return '<div class="top-product"><span>'+esc(p?.name||'Producto')+'</span><b>'+n+' consultas</b></div>';}).join(''):'<p class="muted">Todavía no hay consultas de productos registradas.</p>';
 msg('analytics-msg','Período: últimos '+days+' días. Las ventas registradas manualmente no incluyen automáticamente los pedidos de WhatsApp.');
}
async function refreshAll(){await Promise.all([loadCategories(),loadProducts(),loadOrders(),loadZones(),loadSettings(),loadReviews(),loadCelebrations(),loadSales()]);await loadAnalytics();}
async function boot(){
 const allowed=await isAdmin();if(!allowed){await db.auth.signOut();setLoggedIn(false);msg('login-msg','Esta cuenta no está autorizada como administradora.');return;}
 setLoggedIn(true);await refreshAll();
}
$('login').addEventListener('click',async()=>{
 const email=$('email').value.trim(),password=$('password').value;if(!email||!password){msg('login-msg','Escribe tu correo y contraseña.');return;}
 $('login').disabled=true;$('login').textContent='Entrando…';
 try{const {error}=await db.auth.signInWithPassword({email,password});if(error)throw error;await boot();}
 catch(err){msg('login-msg','No se pudo iniciar sesión. Comprueba los datos y la conexión.');}
 finally{$('login').disabled=false;$('login').textContent='Entrar';}
});
$('logout').addEventListener('click',async()=>{await db.auth.signOut();setLoggedIn(false);});
$('refresh-all').addEventListener('click',refreshAll);$('refresh-orders').addEventListener('click',loadOrders);$('analytics-range').addEventListener('change',loadAnalytics);
document.addEventListener('DOMContentLoaded',async()=>{
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
 $('product-type').value='mayorista';showPriceFields();
 const {data:{session}}=await db.auth.getSession();if(session)await boot();
});
})();