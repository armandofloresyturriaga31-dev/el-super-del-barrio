(() => {
 const $=id=>document.getElementById(id),db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
 let products=[],categories=[],currency="CUP",cart=[];
 const money=(n,c)=>`${c} ${Number(n||0).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function notice(t){$("notice").textContent=t;$("notice").classList.add("show");setTimeout(()=>$("notice").classList.remove("show"),2800);}
 async function load(){const [p,c]=await Promise.all([db.from("products").select("id,name,description,image_url,category_id,product_type,price_cup,price_usd,active").eq("active",true).order("created_at",{ascending:false}),db.from("categories").select("id,name").order("name")]);if(p.error||c.error){notice("No se pudo cargar el catálogo. Revisa la conexión.");return;}products=p.data||[];categories=c.data||[];$("category").innerHTML='<option value="">Todas las categorías</option>'+categories.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("");render();}
 function price(p){return p.product_type==="combo"?p.price_usd:(currency==="CUP"?p.price_cup:p.price_usd);}
 function card(p){const pr=price(p);return `<article class="product"><div class="photo">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:"<span>Foto próximamente</span>"}</div><div class="product-body"><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p><strong>${pr==null?"Consultar precio":money(pr,p.product_type==="combo"?"USD":currency)}</strong><button class="primary add" data-id="${p.id}">Añadir</button></div></article>`;}
 function render(){const term=$("search").value.toLowerCase(),cat=$("category").value,filtered=products.filter(p=>(!cat||p.category_id===cat)&&(`${p.name} ${p.description||""}`).toLowerCase().includes(term));$("wholesale").innerHTML=filtered.filter(p=>p.product_type==="mayorista").map(card).join("")||'<p class="empty">No hay productos al por mayor publicados.</p>';$("combos").innerHTML=filtered.filter(p=>p.product_type==="combo").map(card).join("")||'<p class="empty">No hay combos publicados todavía.</p>';document.querySelectorAll(".add").forEach(b=>b.onclick=()=>add(b.dataset.id));document.querySelectorAll("[data-currency]").forEach(b=>b.classList.toggle("active",b.dataset.currency===currency));drawCart();}
 function add(id){const p=products.find(x=>x.id===id);if(!p)return;const c=p.product_type==="combo"?"USD":currency,x=cart.find(x=>x.id===id&&x.currency===c);if(x)x.qty++;else cart.push({id,name:p.name,price:Number((p.product_type==="combo"?p.price_usd:(c==="CUP"?p.price_cup:p.price_usd))||0),currency:c,qty:1,type:p.product_type});drawCart();}
 function drawCart(){$("cart-items").innerHTML=cart.length?cart.map((x,i)=>`<div class="cart-line"><span>${esc(x.name)} <small>(${x.currency})</small></span><div><button data-minus="${i}">−</button> ${x.qty} <button data-plus="${i}">+</button> <b>${money(x.price*x.qty,x.currency)}</b></div></div>`).join(""):"Aún no has añadido productos.";document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>{const i=+b.dataset.minus;cart[i].qty--;if(cart[i].qty<=0)cart.splice(i,1);drawCart();});document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>{cart[+b.dataset.plus].qty++;drawCart();});const cs=[...new Set(cart.map(x=>x.currency))];$("total").textContent=cs.length?cs.map(c=>money(cart.filter(x=>x.currency===c).reduce((a,x)=>a+x.price*x.qty,0),c)).join(" + "):"$0.00";$("recipient-fields").classList.toggle("hidden",!cart.some(x=>x.type==="combo"));}
 $("search").oninput=render;$("category").onchange=render;document.querySelectorAll("[data-currency]").forEach(b=>b.onclick=()=>{currency=b.dataset.currency;render();});$("clear").onclick=()=>{cart=[];drawCart();};
 $("send").onclick=async()=>{
  if(!cart.length){notice("Añade al menos un producto.");return;}
  const combo=cart.some(x=>x.type==="combo");
  const buyer=$("buyer").value.trim();
  if(!buyer){notice("Escribe el nombre de quien compra.");return;}
  if(combo&&(!$("recipient").value.trim()||!$("address").value.trim())){notice("Completa los datos de entrega del combo.");return;}
  const btn=$("send");
  btn.disabled=true;btn.textContent="Guardando pedido…";
  const popup=window.open("about:blank","_blank");
  try{
   const items=cart.map(x=>({product_id:x.id,quantity:x.qty,currency:x.currency}));
   const {data,error}=await db.rpc("create_customer_order",{
    p_customer_name:buyer,
    p_customer_phone:$("buyerPhone").value.trim()||null,
    p_recipient_name:$("recipient").value.trim()||null,
    p_recipient_phone:$("recipientPhone").value.trim()||null,
    p_delivery_address:$("address").value.trim()||null,
    p_notes:$("notes").value.trim()||null,
    p_items:items
   });
   if(error)throw error;
   const order=Array.isArray(data)?data[0]:data;
   if(!order||!order.order_number)throw new Error("No se recibió la confirmación del pedido.");
   let m=\`Pedido \${order.order_number} — El Súper del Barrio\\n\\n\`;
   cart.forEach(x=>m+=\`• \${x.name} x\${x.qty} — \${money(x.price*x.qty,x.currency)}\\n\`);
   m+=\`\\nComprador: \${buyer}\\nTeléfono: \${$("buyerPhone").value.trim()}\`;
   if(combo)m+=\`\\nRecibe: \${$("recipient").value.trim()}\\nTeléfono del familiar: \${$("recipientPhone").value.trim()}\\nDirección: \${$("address").value.trim()}\`;
   m+=\`\\nNotas: \${$("notes").value.trim()}\\n\\nTotal CUP: \${money(order.total_cup,"CUP")}\\nTotal USD: \${money(order.total_usd,"USD")}\`;
   const url=\`https://wa.me/\${window.STORE_WHATSAPP}?text=\${encodeURIComponent(m)}\`;
   if(popup)popup.location.href=url;else window.location.href=url;
   cart=[];drawCart();
   ["buyer","buyerPhone","recipient","recipientPhone","address","notes"].forEach(id=>$(id).value="");
   notice(\`Pedido \${order.order_number} guardado. Ahora puedes enviarlo por WhatsApp.\`);
  }catch(err){
   if(popup)popup.close();
   console.error(err);
   notice(err.message==="Failed to fetch"?"No se pudo conectar para guardar el pedido. Inténtalo de nuevo.":\`No se pudo guardar el pedido: \${err.message||"error de conexión"}\`);
  }finally{btn.disabled=false;btn.textContent="Enviar pedido por WhatsApp";}
 }
 load();
})();