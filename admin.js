(() => {
 const $=id=>document.getElementById(id);
 const db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
 const BUCKET=window.PRODUCT_IMAGES_BUCKET||"product-images"; let cats=[],currentImage=null;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const msg=(id,t)=>$(id).textContent=t;
 const setIn=on=>{$("login-panel").classList.toggle("hidden",on);$("dashboard").classList.toggle("hidden",!on);};
 async function loadCats(){const {data,error}=await db.from("categories").select("id,name").order("name");if(error){msg("product-msg","No se pudieron cargar las categorías.");return;}cats=data||[];renderCategoryAdmin();$("product-category").innerHTML='<option value="">Sin categoría</option>'+cats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");}
 function renderCategoryAdmin(){
  const box=$("admin-categories");if(!box)return;
  box.innerHTML=cats.map(c=>'<div class="admin-row"><b>'+esc(c.name)+'</b><div><button class="quiet cat-edit" data-id="'+c.id+'">Renombrar</button> <button class="quiet cat-delete" data-id="'+c.id+'" data-name="'+esc(c.name)+'">Eliminar</button></div></div>').join("")||"Todavía no hay categorías.";
  box.querySelectorAll(".cat-edit").forEach(b=>b.onclick=async()=>{const c=cats.find(x=>x.id===b.dataset.id);if(!c)return;const name=prompt("Nuevo nombre para la categoría:",c.name);if(name===null)return;if(!name.trim())return msg("category-msg","Escribe un nombre válido.");const r=await db.from("categories").update({name:name.trim()}).eq("id",c.id);msg("category-msg",r.error?"No se pudo renombrar. Comprueba si el nombre ya existe.":"Categoría actualizada.");await loadCats();});
  box.querySelectorAll(".cat-delete").forEach(b=>b.onclick=async()=>{if(!confirm('¿Eliminar "'+b.dataset.name+'"? Los productos no se borrarán.'))return;const r=await db.from("categories").delete().eq("id",b.dataset.id);msg("category-msg",r.error?"No se pudo eliminar la categoría.":"Categoría eliminada; los productos se conservan.");await loadCats();await loadProducts();});
 }
 async function loadProducts(){const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error){$("admin-products").textContent="No se pudieron cargar los productos.";return;}const rows=data||[];$("admin-products").innerHTML=rows.map(p=>`<div class="admin-row"><div><b>${esc(p.name)}</b><small>${p.product_type==="combo"?"Combo":"Mayorista"} · ${p.active?"Visible":"Oculto"}</small></div><div><button class="quiet edit" data-id="${p.id}">Editar</button> <button class="quiet toggle" data-id="${p.id}" data-active="${p.active}">${p.active?"Ocultar":"Mostrar"}</button> <button class="quiet delete" data-id="${p.id}" data-name="${esc(p.name)}">Eliminar</button></div></div>`).join("")||"Todavía no hay productos.";document.querySelectorAll(".edit").forEach(b=>b.onclick=()=>edit(rows.find(p=>p.id===b.dataset.id)));document.querySelectorAll(".toggle").forEach(b=>b.onclick=()=>toggle(b.dataset.id,b.dataset.active==="true"));document.querySelectorAll(".delete").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.id,b.dataset.name));}
 function edit(p){if(!p)return;$("product-id").value=p.id;$("product-name").value=p.name;$("product-description").value=p.description||"";$("product-type").value=p.product_type;$("product-category").value=p.category_id||"";$("price-cup").value=p.price_cup??"";$("price-usd").value=p.price_usd??"";$("combo-usd").value=p.price_usd??"";$("product-image-url").value=p.image_url||"";currentImage=p.image_url||null;$("image-preview").innerHTML=currentImage?`<img src="${esc(currentImage)}" alt="Foto actual">`:"";$("product-active").checked=!!p.active;showPriceFields();window.scrollTo({top:0,behavior:"smooth"});}
 function clearForm(){$("product-form").reset();$("product-id").value="";$("product-active").checked=true;currentImage=null;$("image-preview").innerHTML="";showPriceFields();}
 function showPriceFields(){const combo=$("product-type").value==="combo";$("wholesale-prices").classList.toggle("hidden",combo);$("combo-price").classList.toggle("hidden",!combo);}
 async function toggle(id,active){const {error}=await db.from("products").update({active:!active}).eq("id",id);msg("product-msg",error?"No se pudo cambiar la visibilidad.":"Visibilidad actualizada.");await loadProducts();}
 async function deleteProduct(id,name){
  if(!window.confirm(`¿Eliminar definitivamente “${name}”? Esta acción no se puede deshacer.`))return;
  msg("product-msg","Eliminando producto…");
  const {error}=await db.from("products").delete().eq("id",id);
  if(error){
   console.error(error);
   msg("product-msg","No se pudo eliminar. Puede estar vinculado a un pedido anterior; en ese caso, usa Ocultar para retirarlo de la tienda y conservar el historial.");
   return;
  }
  msg("product-msg","Producto eliminado definitivamente.");
  if($("product-id").value===id)clearForm();
  await loadProducts();
 }

 async function loadZones(){const box=$("admin-zones");if(!box)return;const r=await db.from("delivery_zones").select("*").order("sort_order").order("name");if(r.error){box.textContent="Falta aplicar la actualización de base de datos para activar las zonas.";return;}const rows=r.data||[];box.innerHTML=rows.map(z=>'<div class="admin-row"><div><b>'+esc(z.name)+'</b><small>'+Number(z.fee).toFixed(2)+' '+z.currency+' · '+(z.active?"Activa":"Desactivada")+'</small></div><div><button class="quiet zone-edit" data-id="'+z.id+'">Editar</button> <button class="quiet zone-toggle" data-id="'+z.id+'" data-active="'+z.active+'">'+(z.active?"Desactivar":"Activar")+'</button> <button class="quiet zone-delete" data-id="'+z.id+'">Eliminar</button></div></div>').join("")||"Todavía no hay zonas.";box.querySelectorAll(".zone-edit").forEach(b=>b.onclick=()=>{const z=rows.find(x=>x.id===b.dataset.id);$("zone-id").value=z.id;$("zone-name").value=z.name;$("zone-fee").value=z.fee;$("zone-currency").value=z.currency;$("zone-active").checked=z.active;});box.querySelectorAll(".zone-toggle").forEach(b=>b.onclick=async()=>{const r=await db.from("delivery_zones").update({active:b.dataset.active!=="true"}).eq("id",b.dataset.id);msg("zone-msg",r.error?"No se pudo cambiar el estado.":"Estado actualizado.");await loadZones();});box.querySelectorAll(".zone-delete").forEach(b=>b.onclick=async()=>{if(!confirm("¿Eliminar esta zona?"))return;const r=await db.from("delivery_zones").delete().eq("id",b.dataset.id);msg("zone-msg",r.error?"No se pudo eliminar.":"Zona eliminada.");await loadZones();});}
 async function loadSettings(){const r=await db.from("store_settings").select("setting_value").eq("setting_key","store_profile").maybeSingle();if(r.error){msg("settings-msg","Falta aplicar la actualización de base de datos para activar estos datos.");return;}const v=r.data?.setting_value||{};$("setting-name").value=v.store_name||"El Súper del Barrio";$("setting-whatsapp").value=v.whatsapp||"5351487790";$("setting-hours").value=v.hours||"";$("setting-announcement").value=v.announcement||"";}
 function wireExtras(){$("zone-reset").onclick=()=>{$("zone-form").reset();$("zone-id").value="";$("zone-fee").value="0";$("zone-active").checked=true;};$("zone-form").onsubmit=async e=>{e.preventDefault();const id=$("zone-id").value;const row={name:$("zone-name").value.trim(),fee:Number($("zone-fee").value),currency:$("zone-currency").value,active:$("zone-active").checked};const q=id?db.from("delivery_zones").update(row).eq("id",id):db.from("delivery_zones").insert(row);const r=await q;msg("zone-msg",r.error?"No se pudo guardar la zona.":"Zona guardada.");$("zone-reset").click();await loadZones();};$("settings-form").onsubmit=async e=>{e.preventDefault();const setting_value={store_name:$("setting-name").value.trim(),whatsapp:$("setting-whatsapp").value.replace(/\\D/g,""),hours:$("setting-hours").value.trim(),announcement:$("setting-announcement").value.trim()};const r=await db.from("store_settings").upsert({setting_key:"store_profile",setting_value});msg("settings-msg",r.error?"No se pudieron guardar los datos.":"Datos del negocio guardados.");};}
 const ORDER_STATUSES=["pendiente","confirmado","preparando","listo","entregado","cancelado"];
 async function loadOrders(){
  const box=$("admin-orders");if(!box)return;
  msg("orders-msg","Cargando pedidos…");
  const result=await db.from("customer_orders").select("id,order_number,created_at,status,customer_name,customer_phone,recipient_name,recipient_phone,delivery_address,notes,total_cup,total_usd").order("created_at",{ascending:false}).limit(100);
  if(result.error){box.textContent="No se pudieron cargar los pedidos.";msg("orders-msg","Comprueba los permisos de lectura.");return;}
  const orders=result.data||[];
  if(!orders.length){box.textContent="Todavía no hay pedidos recibidos.";msg("orders-msg","");return;}
  const ids=orders.map(o=>o.id);
  const itemResult=await db.from("customer_order_items").select("order_id,product_name,quantity,currency,subtotal").in("order_id",ids);
  if(itemResult.error){box.textContent="No se pudieron cargar los detalles de los pedidos.";msg("orders-msg","Comprueba los permisos de customer_order_items.");return;}
  const grouped={};(itemResult.data||[]).forEach(i=>{if(!grouped[i.order_id])grouped[i.order_id]=[];grouped[i.order_id].push(i);});
  box.innerHTML=orders.map(o=>{
   const lines=(grouped[o.id]||[]).map(i=>"<li>"+esc(i.product_name)+" × "+i.quantity+" — "+esc(i.currency)+" "+Number(i.subtotal).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})+"</li>").join("");
   const opts=ORDER_STATUSES.map(s=>"<option value='"+s+"' "+(s===o.status?"selected":"")+">"+s+"</option>").join("");
   let html="<article class='order-card'><div class='order-head'><div><b>"+esc(o.order_number)+"</b><small>"+new Date(o.created_at).toLocaleString("es-ES")+" · "+esc(o.customer_name)+"</small></div><label class='status-control'>Estado<select class='order-status' data-id='"+o.id+"'>"+opts+"</select></label></div><ul>"+(lines||"<li>Sin artículos</li>")+"</ul>";
   html+="<div class='order-details'><p><b>Comprador:</b> "+esc(o.customer_name)+" · "+esc(o.customer_phone||"Sin teléfono")+"</p>";
   if(o.recipient_name)html+="<p><b>Recibe:</b> "+esc(o.recipient_name)+" · "+esc(o.recipient_phone||"")+"</p>";
   if(o.delivery_address)html+="<p><b>Dirección:</b> "+esc(o.delivery_address)+"</p>";
   if(o.notes)html+="<p><b>Notas:</b> "+esc(o.notes)+"</p>";
   html+="</div><div class='order-total'><b>Total CUP: "+Number(o.total_cup||0).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})+"</b><b>Total USD: "+Number(o.total_usd||0).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})+"</b></div><div class='order-actions'><button type='button' class='quiet order-delete' data-id='"+o.id+"' data-number='"+esc(o.order_number)+"'>Borrar registro</button></div></article>";
   return html;
  }).join("");
  box.querySelectorAll(".order-delete").forEach(b=>b.onclick=async()=>{if(!confirm("¿Borrar definitivamente el pedido "+b.dataset.number+" y sus artículos? Esta acción no se puede deshacer."))return;b.disabled=true;msg("orders-msg","Borrando pedido…");const items=await db.from("customer_order_items").delete().eq("order_id",b.dataset.id);if(items.error){b.disabled=false;msg("orders-msg","No se pudieron borrar los artículos del pedido. Revisa los permisos.");return;}const order=await db.from("customer_orders").delete().eq("id",b.dataset.id);if(order.error){b.disabled=false;msg("orders-msg","No se pudo borrar el pedido. Revisa los permisos.");return;}msg("orders-msg","Pedido eliminado.");await loadOrders();});
  box.querySelectorAll(".order-status").forEach(s=>s.onchange=async()=>{
   s.disabled=true;
   const update=await db.from("customer_orders").update({status:s.value}).eq("id",s.dataset.id);
   msg("orders-msg",update.error?"No se pudo actualizar el estado.":"Estado del pedido actualizado.");
   s.disabled=false;
  });
  msg("orders-msg",orders.length+" pedido(s) más recientes.");
 }
 async function checkSession(){const {data}=await db.auth.getSession();if(data.session){const {data:admin}=await db.from("admin_users").select("user_id").eq("user_id",data.session.user.id).maybeSingle();if(!admin){await db.auth.signOut();msg("login-msg","Esta cuenta no está autorizada como administradora.");setIn(false);return;}setIn(true);await loadCats();await loadProducts();await loadOrders();await loadZones();await loadSettings();}else setIn(false);}
 $("login").onclick=async()=>{const {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error){msg("login-msg","No se pudo iniciar sesión. Comprueba los datos.");return;}checkSession();};
 $("refresh-orders")&&($("refresh-orders").onclick=loadOrders);
 $("logout").onclick=async()=>{await db.auth.signOut();setIn(false);};
 $("category-form").onsubmit=async e=>{e.preventDefault();const {error}=await db.from("categories").insert({name:$("category-name").value.trim()});msg("category-msg",error?"No se pudo guardar. Puede que ya exista.":"Categoría guardada.");$("category-name").value="";await loadCats();};
 $("product-type").onchange=showPriceFields;$("reset-product").onclick=clearForm;
 $("product-image-file").onchange=()=>{const f=$("product-image-file").files[0];if(!f){$("image-preview").innerHTML="";return;}if(f.size>5*1024*1024){msg("product-msg","La foto supera 5 MB. Elige una más pequeña.");$("product-image-file").value="";return;}const u=URL.createObjectURL(f);$("image-preview").innerHTML=`<img src="${u}" alt="Vista previa">`;};
 async function uploadPhoto(file){if(file.size>5*1024*1024)throw Error("La foto supera el límite de 5 MB.");if(!file.type.startsWith("image/"))throw Error("El archivo seleccionado no es una imagen.");const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";const path=`${Date.now()}-${crypto.randomUUID()}.${ext}`;const {error}=await db.storage.from(BUCKET).upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});if(error)throw error;const {data}=db.storage.from(BUCKET).getPublicUrl(path);return data.publicUrl;}
 $("product-form").onsubmit=async e=>{e.preventDefault();const btn=$("product-form").querySelector('[type="submit"]');btn.disabled=true;msg("product-msg","Guardando producto…");try{const type=$("product-type").value,isCombo=type==="combo",file=$("product-image-file").files[0];let imageUrl=$("product-image-url").value.trim()||currentImage;if(file)imageUrl=await uploadPhoto(file);const payload={name:$("product-name").value.trim(),description:$("product-description").value.trim()||null,image_url:imageUrl||null,category_id:$("product-category").value||null,product_type:type,price_cup:isCombo?null:($("price-cup").value?Number($("price-cup").value):null),price_usd:isCombo?($("combo-usd").value?Number($("combo-usd").value):null):($("price-usd").value?Number($("price-usd").value):null),active:$("product-active").checked};const id=$("product-id").value;const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);if(result.error)throw result.error;msg("product-msg","Producto guardado correctamente.");clearForm();await loadProducts();}catch(err){console.error(err);msg("product-msg",`No se pudo guardar: ${err.message||"comprueba los permisos y la conexión."}`);}finally{btn.disabled=false;}};
 wireExtras();
 checkSession();
})();