(() => {
'use strict';
const $=id=>document.getElementById(id);
const db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
const fallbackPhone='5351487790',cartKey='esb-cart-v2';
let products=[],categories=[],zones=[],profile={},currency='CUP',activeCategory='',cart={},selected={},cartReady=false;
const money=(n,c='CUP')=>new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n||0))+' '+c;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').trim();
function notice(text){$('notice').textContent=text;$('notice').classList.add('show');window.setTimeout(()=>$('notice').classList.remove('show'),3200);}
function event(type,productId=null){try{db.from('site_events').insert({event_type:type,product_id:productId?String(productId):null}).then(()=>{}).catch(()=>{});}catch(_){}}
function phone(){return String(profile.whatsapp||window.STORE_WHATSAPP||fallbackPhone).replace(/\D/g,'');}
function productCurrency(p){return p.product_type==='combo'?'USD':currency;}
function price(p){const c=productCurrency(p);return c==='USD'?p.price_usd:p.price_cup;}
function stockText(p){if(p.stock===null||p.stock===undefined||p.stock==='')return 'Disponibilidad por confirmar';const n=Number(p.stock);if(n<=0)return 'Agotado';return n===1?'Queda 1 unidad':'Quedan '+n+' unidades';}
function available(p,qty=1){return p.stock===null||p.stock===undefined||Number(p.stock)>=qty;}
function saveCart(){if(!cartReady)return;try{const data=Object.values(cart).map(x=>({id:String(x.product.id),qty:x.qty}));if(data.length)localStorage.setItem(cartKey,JSON.stringify(data));else localStorage.removeItem(cartKey);}catch(_){}}
function restoreCart(){try{const saved=JSON.parse(localStorage.getItem(cartKey)||'[]');if(Array.isArray(saved))saved.forEach(x=>{const p=products.find(y=>String(y.id)===String(x.id));const qty=Math.floor(Number(x.qty));if(p&&qty>0&&available(p,qty))cart[p.id]={product:p,qty};});}catch(_){}cartReady=true;saveCart();}
function renderSettings(){
 const storeName=profile.store_name||'El Súper del Barrio';
 $('store-title').textContent=storeName;$('footerName').textContent=storeName;$('store-tagline').textContent=profile.tagline||'Tu tienda de confianza';
 if(profile.announcement)$('heroDescription').textContent=profile.announcement;
 const wa='https://wa.me/'+phone();
 ['heroWhats','floatingWhats','footerWhats'].forEach(id=>$(id).href=wa);
 $('deliveryZonesText').textContent=profile.delivery_zones||zones.map(z=>z.name).join(', ')||'Consulta disponibilidad';
 $('deliveryHoursText').textContent=profile.delivery_hours||profile.hours||'Consulta por WhatsApp';
 $('deliveryFeesText').textContent=zones.length?zones.map(z=>z.name+': '+money(z.fee,z.currency)).join(' · '):'Se confirma al pedir';
 $('pickupInfoText').textContent=profile.pickup_info||'Coordina por WhatsApp';
 $('deliveryExtraText').textContent=profile.delivery_info||'La tienda confirmará los detalles antes de aceptar el pedido.';
 if(profile.hero_image_url){$('heroImage').src=profile.hero_image_url;$('heroImage').alt='Portada de '+storeName;}
}
function renderCategories(){
 $('category').innerHTML='<option value="">Todas las categorías</option>'+categories.filter(c=>c.active!==false).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');
}
function card(p){
 const c=productCurrency(p),pr=price(p),qty=selected[p.id]||1;
 return '<article class="product-card">'+(p.featured?'<span class="featured-pill">★ Destacado</span>':'')+
 '<button class="product-photo" type="button" data-details="'+esc(p.id)+'" aria-label="Ver detalles de '+esc(p.name)+'">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy" decoding="async">':'<span>🛍️</span>')+'</button>'+
 '<div class="product-body"><div class="stock-pill '+(p.stock!==null&&Number(p.stock)<=0?'out':p.stock!==null&&Number(p.stock)<=3?'low':'')+'">'+esc(stockText(p))+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||'')+'</p><strong class="product-price">'+(pr==null?'Consultar precio':money(pr,c))+'</strong><div class="product-actions"><div class="qty"><button type="button" data-qty="-1" data-id="'+esc(p.id)+'" aria-label="Quitar una unidad">−</button><span>'+qty+'</span><button type="button" data-qty="1" data-id="'+esc(p.id)+'" aria-label="Añadir una unidad">+</button></div><button type="button" class="primary add-cart" data-add="'+esc(p.id)+'" '+(p.stock!==null&&Number(p.stock)<=0?'disabled':'')+'>Añadir</button></div></div></article>';
}
function draw(){
 const term=normalize($('search').value),terms=term.split(/\s+/).filter(Boolean);
 const shown=products.filter(p=>(!activeCategory||String(p.category_id)===String(activeCategory))&&terms.every(t=>normalize(p.name+' '+(p.description||'')).includes(t)));
 $('catalogCount').textContent=shown.length+' producto'+(shown.length===1?'':'s');
 const featured=shown.filter(p=>p.featured);
 let html='';
 if(featured.length&&!term&&!activeCategory)html+='<section class="featured-section"><h3>⭐ Productos destacados</h3><div class="products-grid">'+featured.map(card).join('')+'</div></section>';
 const groups=categories.filter(c=>c.active!==false).map(c=>({id:c.id,name:c.name,items:shown.filter(p=>String(p.category_id)===String(c.id))})).filter(g=>g.items.length);
 const uncategorized=shown.filter(p=>!p.category_id||!categories.some(c=>String(c.id)===String(p.category_id)));
 if(!categories.length)groups.push({id:'all',name:'Nuestros productos',items:shown});
 groups.forEach(g=>{html+='<section class="category-block"><h3 class="category-title">'+esc(g.name)+'</h3><div class="products-grid">'+g.items.map(card).join('')+'</div></section>';});
 if(uncategorized.length&&categories.length)html+='<section class="category-block"><h3 class="category-title">Otros productos</h3><div class="products-grid">'+uncategorized.map(card).join('')+'</div></section>';
 $('products').innerHTML=html||'<div class="empty">'+(term?'No encontramos productos con esa búsqueda. Prueba otra palabra.':'No hay productos disponibles por el momento. Escríbenos por WhatsApp.')+'</div>';
}
function totals(){
 const sums={CUP:0,USD:0};
 Object.values(cart).forEach(x=>{const c=productCurrency(x.product);sums[c]+=Number(price(x.product)||0)*x.qty;});
 return sums;
}
function selectedZone(){return zones.find(z=>String(z.id)===$('deliveryZone').value)||null;}
function delivery(){return document.querySelector('input[name="delivery"]:checked')?.value==='home'?selectedZone():null;}
function cartRender(){
 saveCart();const entries=Object.values(cart);const count=entries.reduce((s,x)=>s+x.qty,0);
 $('cartCount').textContent=count;$('cartItems').innerHTML='';
 if(!entries.length){$('cartPanel').classList.remove('visible');$('cartItems').innerHTML='<p class="cart-empty">Todavía no has añadido productos.</p>';$('cartTotal').textContent='0 CUP';return;}
 $('cartPanel').classList.add('visible');
 entries.forEach(({product:p,qty})=>{
  const row=document.createElement('div');row.className='cart-line';
  const info=document.createElement('div');info.className='cart-line-info';info.innerHTML='<strong>'+esc(p.name)+'</strong><small>'+money(price(p),productCurrency(p))+' por unidad</small>';
  const controls=document.createElement('div');controls.className='cart-line-controls';
  controls.innerHTML='<button type="button" data-cart="-1" data-id="'+esc(p.id)+'" aria-label="Restar">−</button><b>'+qty+'</b><button type="button" data-cart="1" data-id="'+esc(p.id)+'" aria-label="Sumar">+</button><button type="button" class="remove-item" data-remove="'+esc(p.id)+'" aria-label="Eliminar">×</button>';
  const total=document.createElement('strong');total.textContent=money(Number(price(p)||0)*qty,productCurrency(p));
  row.append(info,controls,total);$('cartItems').append(row);
 });
 const sums=totals();const z=delivery();
 $('cartSubtotalRows').innerHTML=Object.entries(sums).filter(([,v])=>v>0).map(([c,v])=>'<div class="breakdown-row"><span>Productos ('+c+')</span><strong>'+money(v,c)+'</strong></div>').join('');
 $('deliveryLabel').textContent=z?'Envío · '+z.name:'Envío · Recogida en tienda';
 $('deliveryAmount').textContent=z?money(z.fee,z.currency):'Gratis';
 const totalLines=Object.entries(sums).filter(([,v])=>v>0).map(([c,v])=>money(v+(z&&z.currency===c?Number(z.fee):0),c));
 if(z&&!sums[z.currency])totalLines.push(money(z.fee,z.currency));
 $('cartTotal').textContent=totalLines.join(' + ')||'0 CUP';
 updateChange();
}
function changeCart(id,delta){
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 const next=(cart[id]?.qty||0)+delta;
 if(next<=0)delete cart[id];
 else if(!available(p,next)){notice('No hay suficientes unidades disponibles de '+p.name+'.');return;}
 else cart[id]={product:p,qty:next};
 cartRender();
}
function updateChange(){
 const preview=$('changePreview');if(!preview)return;
 if(document.querySelector('input[name="delivery"]:checked')?.value!=='home'){preview.textContent='El pedido se recogerá en la tienda.';return;}
 const z=selectedZone(),sums=totals(),amount=Number($('cashAmount').value);
 if(!z){preview.textContent='Selecciona la zona para calcular el total y el vuelto.';return;}
 const total=Number(sums[z.currency]||0)+Number(z.fee||0);
 if(!Number.isFinite(amount)||!$('cashAmount').value){preview.textContent='Total estimado en '+z.currency+': '+money(total,z.currency);return;}
 preview.classList.toggle('warning',amount<total);
 preview.textContent=amount<total?'El efectivo debe cubrir al menos '+money(total,z.currency)+'.':'Vuelto estimado: '+money(amount-total,z.currency);
}
function addEventListeners(){
 $('products').addEventListener('click',e=>{
  const detail=e.target.closest('[data-details]');if(detail){openProduct(detail.dataset.details);return;}
  const add=e.target.closest('[data-add]');if(add){changeCart(add.dataset.add,selected[add.dataset.add]||1);selected[add.dataset.add]=1;draw();notice('Producto añadido al carrito.');}
  const qty=e.target.closest('[data-qty]');if(qty){const id=qty.dataset.id;selected[id]=Math.max(1,(selected[id]||1)+Number(qty.dataset.qty));draw();}
 });
 $('products').addEventListener('keydown',()=>{});
 $('cartItems').addEventListener('click',e=>{
  const b=e.target.closest('[data-cart]');if(b){changeCart(b.dataset.id,Number(b.dataset.cart));return;}
  const r=e.target.closest('[data-remove]');if(r){delete cart[r.dataset.remove];cartRender();}
 });
 $('search').addEventListener('input',draw);$('category').addEventListener('change',()=>{activeCategory=$('category').value;draw();});
 document.querySelectorAll('[data-currency]').forEach(b=>b.addEventListener('click',()=>{currency=b.dataset.currency;document.querySelectorAll('[data-currency]').forEach(x=>x.classList.toggle('active',x===b));draw();}));
 $('deliveryZone').addEventListener('change',()=>{cartRender();});$('cashAmount').addEventListener('input',updateChange);
 document.querySelectorAll('input[name="delivery"]').forEach(r=>r.addEventListener('change',()=>{$('deliveryFields').hidden=r.value!=='home';$('deliveryZone').required=r.value==='home';$('customerAddress').required=r.value==='home';$('cashAmount').required=r.value==='home';cartRender();}));
 $('cartJump').addEventListener('click',()=>$('cartPanel').scrollIntoView({behavior:'smooth',block:'center'}));
 $('clearCart').addEventListener('click',()=>{if(!Object.keys(cart).length)return;if(confirm('¿Vaciar todo el carrito?')){cart={};cartRender();}});
 $('shareCart').addEventListener('click',shareCart);
 $('printReceipt').addEventListener('click',printReceipt);
 $('orderForm').addEventListener('submit',submitOrder);
 $('reviewForm').addEventListener('submit',submitReview);
 $('modalClose').addEventListener('click',closeModal);
 $('productModal').addEventListener('click',e=>{if(e.target===$('productModal'))closeModal();});
 $('modalAdd').addEventListener('click',()=>{changeCart($('modalAdd').dataset.id,1);closeModal();});
 $('heroWhats').addEventListener('click',()=>event('whatsapp_click'));
 $('floatingWhats').addEventListener('click',()=>event('whatsapp_click'));
 $('footerWhats').addEventListener('click',()=>event('whatsapp_click'));
}
function openProduct(id){
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 $('modalImage').innerHTML=p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" decoding="async">':'🛍️';
 $('modalTitle').textContent=p.name;$('modalDescription').textContent=p.description||'Consulta cualquier detalle con la tienda.';
 $('modalPrice').textContent=price(p)==null?'Consultar precio':money(price(p),productCurrency(p));
 $('modalStock').textContent=stockText(p);$('modalAdd').dataset.id=p.id;$('modalAdd').disabled=p.stock!==null&&Number(p.stock)<=0;
 $('productModal').classList.add('open');$('productModal').setAttribute('aria-hidden','false');event('product_view',p.id);
}
function closeModal(){$('productModal').classList.remove('open');$('productModal').setAttribute('aria-hidden','true');}
function antiSpam(form){const started=Number(form.dataset.startedAt||0);return !form.querySelector('[name="website"]')?.value.trim()&&Date.now()-started>1800&&!form.dataset.submitting;}
function formatItems(){return Object.values(cart).map(x=>({product:x.product,qty:x.qty,currency:productCurrency(x.product)}));}
function whatsappText(orderNo=null){
 const lines=['Hola, quiero realizar un pedido en '+(profile.store_name||'El Súper del Barrio')+'.',orderNo?'Pedido: '+orderNo:'',''];
 const sums=totals();
 formatItems().forEach(x=>lines.push('• '+x.qty+' × '+x.product.name+' — '+money(Number(price(x.product)||0)*x.qty,x.currency)));
 lines.push('');Object.entries(sums).filter(([,v])=>v>0).forEach(([c,v])=>lines.push('Subtotal '+c+': '+money(v,c)));
 const z=delivery();if(z)lines.push('Envío ('+z.name+'): '+money(z.fee,z.currency));
 if(z&&$('cashAmount').value)lines.push('Efectivo que entregará: '+money(Number($('cashAmount').value),z.currency),'Vuelto estimado: '+money(Math.max(0,Number($('cashAmount').value)-Number(sums[z.currency]||0)-Number(z.fee)),z.currency));
 lines.push('','Comprador: '+$('customerName').value.trim(),'Teléfono: '+$('customerPhone').value.trim(),'Entrega: '+(z?'A domicilio':'Recogida en tienda'));
 if(z)lines.push('Dirección: '+$('customerAddress').value.trim());
 if($('orderNotes').value.trim())lines.push('Notas: '+$('orderNotes').value.trim());
 lines.push('','Confirmen disponibilidad y el pedido, por favor. Gracias.');
 return lines.filter(x=>x!==null).join('\n');
}
async function submitOrder(e){
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('[type="submit"]');
 if(!antiSpam(form)){notice('Espera un momento y vuelve a enviar el formulario.');return;}
 if(!Object.keys(cart).length){notice('Añade al menos un producto al carrito.');return;}
 if(!form.reportValidity())return;
 const z=delivery();if(z&&(!$('customerAddress').value.trim()||Number($('cashAmount').value)<Number(totals()[z.currency]||0)+Number(z.fee))){notice('Revisa la dirección y el efectivo que entregarás.');return;}
 const popup=window.open('about:blank','_blank');button.disabled=true;button.textContent='Guardando pedido…';form.dataset.submitting='true';
 try{
  const items=formatItems().map(x=>({product_id:x.product.id,quantity:x.qty,currency:x.currency}));
  const notes=[$('orderNotes').value.trim(),z?'Entrega: '+z.name+' · Tarifa informativa: '+money(z.fee,z.currency):'',$('cashAmount').value&&z?'Efectivo: '+money($('cashAmount').value,z.currency):''].filter(Boolean).join(' | ')||null;
  const {data,error}=await db.rpc('create_customer_order',{p_customer_name:$('customerName').value.trim(),p_customer_phone:$('customerPhone').value.trim()||null,p_recipient_name:null,p_recipient_phone:null,p_delivery_address:z?$('customerAddress').value.trim():null,p_notes:notes,p_items:items});
  if(error)throw error;const order=Array.isArray(data)?data[0]:data;
  if(!order?.order_number)throw new Error('No se recibió la confirmación del pedido.');
  const url='https://wa.me/'+phone()+'?text='+encodeURIComponent(whatsappText(order.order_number));
  if(popup)popup.location.href=url;else window.location.href=url;
  notice('Pedido '+order.order_number+' guardado. Continúa en WhatsApp.');
  cart={};cartRender();form.reset();form.dataset.startedAt=String(Date.now());$('deliveryFields').hidden=true;$('deliveryZone').required=false;$('customerAddress').required=false;$('cashAmount').required=false;
 }catch(err){if(popup)popup.close();console.error(err);notice('No se pudo guardar el pedido. Comprueba tu conexión e inténtalo de nuevo.');}
 finally{button.disabled=false;button.textContent='Guardar pedido y continuar por WhatsApp';delete form.dataset.submitting;}
}
async function shareCart(){
 const entries=formatItems();if(!entries.length){notice('Añade productos antes de compartir el carrito.');return;}
 const text=whatsappText();try{if(navigator.share)await navigator.share({title:'Mi carrito · El Súper del Barrio',text});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);notice('Resumen copiado. Puedes pegarlo en WhatsApp.');}else window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener');}catch(_){}
}
function printReceipt(){
 if(!Object.keys(cart).length){notice('Añade productos antes de preparar el comprobante.');return;}
 const z=delivery(),sums=totals(),rows=formatItems().map(x=>'<tr><td>'+esc(x.product.name)+'</td><td>'+x.qty+'</td><td>'+money(price(x.product),x.currency)+'</td><td>'+money(Number(price(x.product)||0)*x.qty,x.currency)+'</td></tr>').join('');
 const w=window.open('','_blank');if(!w){notice('Permite las ventanas emergentes para imprimir el comprobante.');return;}
 const rowsTotal=Object.entries(sums).filter(([,v])=>v>0).map(([c,v])=>'<p><b>Subtotal '+c+':</b> '+money(v,c)+'</p>').join('');
 w.document.write('<!doctype html><html lang="es"><meta charset="utf-8"><title>Comprobante · El Súper del Barrio</title><style>body{font:14px Arial,sans-serif;color:#20362a;padding:24px}main{max-width:720px;margin:auto;border:1px solid #dce8df;border-radius:14px;padding:24px}h1{color:#173b30}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:9px 4px;border-bottom:1px solid #ddd}.actions{margin:18px 0}@media print{button{display:none}}</style><main><h1>El Súper del Barrio</h1><p>Resumen informativo · '+new Date().toLocaleString('es-CU')+'</p><table><thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Importe</th></tr></thead><tbody>'+rows+'</tbody></table>'+rowsTotal+(z?'<p><b>Entrega:</b> '+esc(z.name)+' · '+money(z.fee,z.currency)+'</p>':'<p><b>Modalidad:</b> Recogida en tienda</p>')+'<p><b>Cliente:</b> '+esc($('customerName').value||'No indicado')+'</p><p><b>Teléfono:</b> '+esc($('customerPhone').value||'No indicado')+'</p>'+(z?'<p><b>Dirección:</b> '+esc($('customerAddress').value||'No indicada')+'</p>':'')+'<p>Este comprobante es informativo. El pedido requiere confirmación de la tienda.</p><button onclick="window.print()">Imprimir / Guardar como PDF</button></main><script>setTimeout(()=>window.print(),400)<\/script></html>');
 w.document.close();
}
async function loadReviews(){
 try{const {data,error}=await db.from('customer_reviews').select('display_name,rating,comment,created_at').eq('status','approved').order('created_at',{ascending:false}).limit(20);if(error)throw error;
 const rows=data||[],avg=rows.length?rows.reduce((a,r)=>a+Number(r.rating),0)/rows.length:0;
 $('reviewAverage').textContent=rows.length?avg.toFixed(1).replace('.',',')+'/5':'—';$('reviewAverageStars').textContent='★'.repeat(Math.round(avg))+'☆'.repeat(5-Math.round(avg));$('reviewCount').textContent=rows.length?rows.length+' opinión(es) publicadas':'Todavía no hay valoraciones publicadas';
 $('reviewList').innerHTML=rows.length?rows.map(r=>'<article class="review-card"><div class="review-card-head"><strong>'+esc(r.display_name||'Cliente')+'</strong><span class="review-stars">'+'★'.repeat(Number(r.rating))+'☆'.repeat(5-Number(r.rating))+'</span></div><p>'+esc(r.comment)+'</p><small>'+new Date(r.created_at).toLocaleDateString('es-CU')+'</small></article>').join(''):'<div class="reviews-empty">Aún no hay opiniones publicadas. ¡Puedes ser la primera persona en compartir su experiencia!</div>';
 }catch(_){$('reviewList').innerHTML='<div class="reviews-empty">Las opiniones estarán disponibles cuando se active esta función.</div>';}
}
async function submitReview(e){
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type="submit"]');
 if(!antiSpam(form)){$('reviewFeedback').textContent='Espera un momento y vuelve a intentarlo.';return;}
 const rating=Number($('reviewRating').value),comment=$('reviewComment').value.trim();
 if(!rating||comment.length<5){$('reviewFeedback').textContent='Selecciona una valoración y escribe al menos 5 caracteres.';return;}
 button.disabled=true;form.dataset.submitting='true';
 try{const {error}=await db.from('customer_reviews').insert({display_name:$('reviewName').value.trim().slice(0,40)||'Cliente',rating,comment,status:'pending'});if(error)throw error;form.reset();$('reviewFeedback').textContent='¡Gracias! Tu opinión quedó pendiente de revisión.';}
 catch(_){$('reviewFeedback').textContent='No se pudo enviar. Comprueba tu conexión e inténtalo de nuevo.';}
 finally{button.disabled=false;delete form.dataset.submitting;form.dataset.startedAt=String(Date.now());}
}
async function loadSecondary(){
 let catQuery=db.from('categories').select('id,name,active,sort_order').order('sort_order').order('name');
 const [catRes,zoneRes,settingsRes,seasonRes]=await Promise.allSettled([
  catQuery,
  db.from('delivery_zones').select('id,name,fee,currency,sort_order').eq('active',true).order('sort_order').order('name'),
  db.from('store_settings').select('setting_value').eq('setting_key','store_profile').maybeSingle(),
  db.from('store_celebrations').select('name,message,decoration_theme').eq('is_active',true).maybeSingle()
 ]);
 if(catRes.status==='fulfilled'&&!catRes.value.error){categories=catRes.value.data||[];renderCategories();draw();}
 else {const fallback=await db.from('categories').select('id,name').order('name');if(!fallback.error){categories=(fallback.data||[]).map(c=>({...c,active:true}));renderCategories();draw();}}
 if(zoneRes.status==='fulfilled'&&!zoneRes.value.error){zones=zoneRes.value.data||[];$('deliveryZone').innerHTML='<option value="">Selecciona tu zona</option>'+zones.map(z=>'<option value="'+esc(z.id)+'">'+esc(z.name)+' · '+money(z.fee,z.currency)+'</option>').join('');renderSettings();cartRender();}
 if(settingsRes.status==='fulfilled'&&!settingsRes.value.error){profile=settingsRes.value.data?.setting_value||{};renderSettings();}
 if(seasonRes.status==='fulfilled'&&!seasonRes.value.error&&seasonRes.value.data){$('seasonalBadge').textContent=seasonRes.value.data.message||seasonRes.value.data.name;$('seasonalBadge').hidden=false;}
}
async function loadProducts(){
 let result=await db.from('products').select('id,name,description,image_url,category_id,product_type,price_cup,price_usd,active,stock,featured,sort_order,created_at').eq('active',true).order('sort_order').order('created_at',{ascending:false});
 if(result.error&&/stock|featured|sort_order/i.test(result.error.message||'')){
  result=await db.from('products').select('id,name,description,image_url,category_id,product_type,price_cup,price_usd,active,created_at').eq('active',true).order('created_at',{ascending:false});
 }
 if(result.error){
  try{const cached=JSON.parse(localStorage.getItem('esb-catalog-v1')||'[]');if(Array.isArray(cached)&&cached.length){products=cached;restoreCart();draw();cartRender();notice('Mostrando el último catálogo guardado. Algunas funciones necesitan conexión.');return;}}catch(_){}
  throw result.error;
 }
 products=(result.data||[]).map(p=>({...p,stock:p.stock??null,featured:!!p.featured}));
 try{localStorage.setItem('esb-catalog-v1',JSON.stringify(products));}catch(_){}
 restoreCart();draw();cartRender();
}
async function init(){
 $('year').textContent=new Date().getFullYear();$('orderForm').dataset.startedAt=String(Date.now());$('reviewForm').dataset.startedAt=String(Date.now());
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
 addEventListeners();
 event('page_view');
 try{await loadProducts();}catch(err){console.error(err);$('products').innerHTML='<div class="empty">No pudimos cargar el catálogo. Comprueba tu conexión e inténtalo de nuevo.</div>';}
 loadSecondary();loadReviews();
}
document.addEventListener('DOMContentLoaded',init);
})();