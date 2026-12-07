(() => {
  const $=id=>document.getElementById(id);
  const ready=window.SUPABASE_URL&&window.SUPABASE_PUBLISHABLE_KEY&&!window.SUPABASE_PUBLISHABLE_KEY.includes("PEGA_AQUI");
  const db=ready?window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY):null;
  let cats=[];
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function msg(id,t){$(id).textContent=t;}
  function setLoggedIn(on){$("login-panel").classList.toggle("hidden",on);$("dashboard").classList.toggle("hidden",!on);}
  async function loadCats(){
    const {data,error}=await db.from("categories").select("id,name").order("name");
    if(error){msg("product-msg","No se pudieron cargar las categorías.");return;}
    cats=data||[];$("product-category").innerHTML='<option value="">Sin categoría</option>'+cats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
  }
  async function loadProducts(){
    const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
    if(error){$("admin-products").textContent="No se pudieron cargar los productos.";return;}
    $("admin-products").innerHTML=(data||[]).map(p=>`<div class="admin-row"><div><b>${esc(p.name)}</b><small>${p.product_type==="combo"?"Combo":"Mayorista"} · ${p.active?"Visible":"Oculto"}</small></div><div><button class="quiet edit" data-id="${p.id}">Editar</button><button class="quiet toggle" data-id="${p.id}" data-active="${p.active}">${p.active?"Ocultar":"Mostrar"}</button></div></div>`).join("")||"Todavía no hay productos.";
    document.querySelectorAll(".edit").forEach(b=>b.onclick=()=>edit((data||[]).find(p=>p.id===b.dataset.id)));
    document.querySelectorAll(".toggle").forEach(b=>b.onclick=()=>toggle(b.dataset.id,b.dataset.active==="true"));
  }
  function edit(p){if(!p)return;$("product-id").value=p.id;$("product-name").value=p.name;$("product-description").value=p.description||"";$("product-type").value=p.product_type;$("product-category").value=p.category_id||"";$("price-cup").value=p.price_cup??"";$("price-usd").value=p.price_usd??"";$("combo-usd").value=p.price_usd??"";$("product-image").value=p.image_url||"";$("product-active").checked=!!p.active;showPriceFields();}
  function clearForm(){$("product-form").reset();$("product-id").value="";$("product-active").checked=true;showPriceFields();}
  function showPriceFields(){const combo=$("product-type").value==="combo";$("wholesale-prices").classList.toggle("hidden",combo);$("combo-price").classList.toggle("hidden",!combo);}
  async function toggle(id,active){const {error}=await db.from("products").update({active:!active}).eq("id",id);msg("product-msg",error?"No se pudo cambiar la visibilidad.":"Visibilidad actualizada.");loadProducts();}
  $("login").onclick=async()=>{if(!db){msg("login-msg","Primero configura la clave publishable en config.js.");return;}const {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error){msg("login-msg","No se pudo iniciar sesión. Comprueba el correo y la contraseña.");return;}await checkSession();};
  $("logout").onclick=async()=>{await db.auth.signOut();setLoggedIn(false);};
  async function checkSession(){if(!db){msg("login-msg","Falta configurar config.js.");return;}const {data}=await db.auth.getSession();if(data.session){setLoggedIn(true);await loadCats();await loadProducts();}else setLoggedIn(false);}
  $("category-form").onsubmit=async e=>{e.preventDefault();const {error}=await db.from("categories").insert({name:$("category-name").value.trim()});msg("category-msg",error?"No se pudo guardar. Puede que la categoría ya exista.":"Categoría guardada.");$("category-name").value="";await loadCats();};
  $("product-type").onchange=showPriceFields;$("reset-product").onclick=clearForm;
  $("product-form").onsubmit=async e=>{
    e.preventDefault();
    const type=$("product-type").value, isCombo=type==="combo";
    const payload={name:$("product-name").value.trim(),description:$("product-description").value.trim()||null,image_url:$("product-image").value.trim()||null,category_id:$("product-category").value||null,product_type:type,price_cup:isCombo?null:($("price-cup").value?Number($("price-cup").value):null),price_usd:isCombo?($("combo-usd").value?Number($("combo-usd").value):null):($("price-usd").value?Number($("price-usd").value):null),active:$("product-active").checked};
    const id=$("product-id").value;
    const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);
    msg("product-msg",result.error?"No se pudo guardar. Revisa los datos y los permisos.":"Producto guardado correctamente.");
    if(!result.error){clearForm();await loadProducts();}
  };
  checkSession();
})();