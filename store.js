(() => {
  const $ = (id) => document.getElementById(id);
  const cfg = window.SUPABASE_URL && window.SUPABASE_PUBLISHABLE_KEY;
  const ready = cfg && !window.SUPABASE_PUBLISHABLE_KEY.includes("PEGA_AQUI");
  const db = ready ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY) : null;
  let products = [], categories = [], currency = "CUP", cart = [];
  const money = (n, c) => `${c} ${Number(n || 0).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  function notice(msg){ $("notice").textContent=msg; $("notice").classList.add("show"); setTimeout(()=>$("notice").classList.remove("show"),2800); }
  async function load(){
    if(!db){ notice("Falta configurar la clave publishable en config.js."); return; }
    const [p,c] = await Promise.all([
      db.from("products").select("id,name,description,image_url,category_id,product_type,price_cup,price_usd,active").eq("active",true).order("created_at",{ascending:false}),
      db.from("categories").select("id,name").order("name")
    ]);
    if(p.error || c.error){ notice("No se pudo cargar el catálogo. Revisa la configuración y los permisos."); console.error(p.error,c.error); return; }
    products=p.data||[]; categories=c.data||[];
    $("category").innerHTML='<option value="">Todas las categorías</option>'+categories.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("");
    render();
  }
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function price(p){return p.product_type==="combo"?p.price_usd:(currency==="CUP"?p.price_cup:p.price_usd);}
  function card(p){const pr=price(p);return `<article class="product"><div class="photo">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:'<span>Foto próximamente</span>'}</div><div class="product-body"><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p><strong>${pr==null?"Consultar precio":money(pr,p.product_type==="combo"?"USD":currency)}</strong><button class="primary add" data-id="${p.id}">Añadir</button></div></article>`;}
  function render(){
    const term=$("search").value.toLowerCase(), cat=$("category").value;
    const filtered=products.filter(p=>(!cat||p.category_id===cat)&&(`${p.name} ${p.description||""}`).toLowerCase().includes(term));
    $("wholesale").innerHTML=filtered.filter(p=>p.product_type==="mayorista").map(card).join("")||'<p class="empty">No hay productos al por mayor publicados.</p>';
    $("combos").innerHTML=filtered.filter(p=>p.product_type==="combo").map(card).join("")||'<p class="empty">No hay combos publicados todavía.</p>';
    document.querySelectorAll(".add").forEach(b=>b.addEventListener("click",()=>add(b.dataset.id)));
    document.querySelectorAll('[data-currency]').forEach(b=>b.classList.toggle("active",b.dataset.currency===currency));
    drawCart();
  }
  function add(id){const p=products.find(x=>x.id===id);if(!p)return;const c=p.product_type==="combo"?"USD":currency;const existing=cart.find(x=>x.id===id&&x.currency===c);if(existing)existing.qty++;else cart.push({id,name:p.name,price:Number(p.product_type==="combo"?p.price_usd:(c==="CUP"?p.price_cup:p.price_usd)||0),currency:c,qty:1,type:p.product_type});drawCart();}
  function drawCart(){
    $("cart-items").innerHTML=cart.length?cart.map((x,i)=>`<div class="cart-line"><span>${esc(x.name)} <small>(${x.currency})</small></span><div><button data-minus="${i}">−</button> ${x.qty} <button data-plus="${i}">+</button> <b>${money(x.price*x.qty,x.currency)}</b></div></div>`).join(""):"Aún no has añadido productos.";
    document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>{const x=cart[+b.dataset.minus];x.qty--;if(x.qty<=0)cart.splice(+b.dataset.minus,1);drawCart();});
    document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>{cart[+b.dataset.plus].qty++;drawCart();});
    const currencies=[...new Set(cart.map(x=>x.currency))];
    $("total").textContent=currencies.length?currencies.map(c=>money(cart.filter(x=>x.currency===c).reduce((a,x)=>a+x.price*x.qty,0),c)).join(" + "):"$0.00";
    $("recipient-fields").classList.toggle("hidden",!cart.some(x=>x.type==="combo"));
  }
  $("search").addEventListener("input",render);$("category").addEventListener("change",render);
  document.querySelectorAll("[data-currency]").forEach(b=>b.addEventListener("click",()=>{currency=b.dataset.currency;render();}));
  $("clear").onclick=()=>{cart=[];drawCart();};
  $("send").onclick=()=>{
    if(!cart.length){notice("Añade al menos un producto.");return;}
    const combo=cart.some(x=>x.type==="combo");
    if(!$("buyer").value.trim()){notice("Escribe el nombre de quien compra.");return;}
    if(combo&&(!$("recipient").value.trim()||!$("address").value.trim())){notice("Completa los datos de entrega del combo.");return;}
    const groups=[...new Set(cart.map(x=>x.currency))];
    let msg="Hola, quiero realizar este pedido en El Súper del Barrio:%0A";
    cart.forEach(x=>{msg+=`%0A• ${encodeURIComponent(x.name)} x${x.qty} — ${encodeURIComponent(money(x.price*x.qty,x.currency))}`;});
    msg+=`%0A%0AComprador: ${encodeURIComponent($("buyer").value)}%0ATeléfono: ${encodeURIComponent($("buyerPhone").value)}`;
    if(combo)msg+=`%0ARecibe: ${encodeURIComponent($("recipient").value)}%0ATeléfono del familiar: ${encodeURIComponent($("recipientPhone").value)}%0ADirección: ${encodeURIComponent($("address").value)}`;
    msg+=`%0ANotas: ${encodeURIComponent($("notes").value)}`;
    msg+=`%0ATotales separados: ${encodeURIComponent(groups.map(c=>money(cart.filter(x=>x.currency===c).reduce((a,x)=>a+x.price*x.qty,0),c)).join(" + "))}`;
    window.open(`https://wa.me/${window.STORE_WHATSAPP}?text=${msg}`,"_blank");
  };
  load();
})();