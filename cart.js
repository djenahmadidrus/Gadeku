
function load(key,fallback){
 try{
  const data=localStorage.getItem(key);
  return data===null?fallback:JSON.parse(data);
 }catch(e){return fallback}
}

let products=[];

let orders=load("Ga'deku_orders",[]);
let cart=load("Ga'deku_cart",[]);
let settings=load("Ga'deku_settings",{name:"Ga'deku",shipping:10000});

const CURRENT_USER=sessionStorage.getItem("Ga'deku_user");

async function loadProductsFromAPI() {
  try {
    const response = await fetch('https://dummyjson.com/products');
    const json = await response.json();
    products = json.products.map(function(p){
      return {
        id: p.id,
        name: p.title,
        price: parseFloat(p.price),
        cat: p.category || 'Semua',
        stock: p.stock || 0,
        img: p.images && p.images[0] ? p.images[0] : '',
        desc: p.description || '',
        sku: p.sku || ''
      };
    });
    saveData();
  } catch (error) { console.error('Gagal mengambil data produk:', error); }
}


/*
 CATEGORY SYSTEM
 Selected category is stored as a category name.
 Categories are always generated from current products.
*/

let category="Semua";

function getCategories(){
 const unique=new Map();

 products.forEach(p=>{
  const name=String(p.cat||"").trim();
  if(name){
   const key=name.toLocaleLowerCase("id-ID");
   if(!unique.has(key))unique.set(key,name);
  }
 });

 return ["Semua",...Array.from(unique.values())];
}

function normalizeCategorySelection(){
 const categories=getCategories();

 if(category!=="Semua"&&!categories.some(
  c=>c.toLocaleLowerCase("id-ID")===category.toLocaleLowerCase("id-ID")
  )){
  category="Semua";
 }
}

function saveData(){
 localStorage.setItem("Ga'deku_products",JSON.stringify(products));
 localStorage.setItem("Ga'deku_orders",JSON.stringify(orders));
 localStorage.setItem("Ga'deku_cart",JSON.stringify(cart));
 localStorage.setItem("Ga'deku_settings",JSON.stringify(settings));
}

const rupiah=n=>"Rp"+Number(n).toLocaleString("id-ID");

function safeImage(url){
 return url||"https://placehold.co/400x300?text=Ga'deku";
}

/* CATEGORY RENDER */

function renderCategories(){
 normalizeCategorySelection();

 const container=document.getElementById("categories");
 if(!container) return;
 const categories=getCategories();

 container.replaceChildren();

 categories.forEach(cat=>{
  const button=document.createElement("button");
  button.type="button";
  button.className=
   category.toLocaleLowerCase("id-ID")===
   cat.toLocaleLowerCase("id-ID")?"active":"";

  const count=cat==="Semua"
   ?products.length
   :products.filter(p=>
     String(p.cat||"").trim().toLocaleLowerCase("id-ID")===
     cat.toLocaleLowerCase("id-ID")
    ).length;

  button.textContent=cat+" ("+count+")";

  button.addEventListener("click",()=>{
   category=cat;
   renderCategories();
   renderProducts();
  });

  container.appendChild(button);
 });
}

function setCategory(cat){
 category=cat;
 renderCategories();
 renderProducts();
}

/* PRODUCT RENDER */

function renderProducts(){
  normalizeCategorySelection();

  const searchEl=document.getElementById("search");
  if(!searchEl) return;
  const q=searchEl.value
  .trim().toLocaleLowerCase("id-ID");

  const filtered=products.filter(p=>{
   const name=String(p.name||"").toLocaleLowerCase("id-ID");
   const cat=String(p.cat||"").trim().toLocaleLowerCase("id-ID");

   const matchCategory=
    category==="Semua"||
    cat===category.toLocaleLowerCase("id-ID");

   const matchSearch=
    name.includes(q)||cat.includes(q);

   return matchCategory&&matchSearch;
  });

  const container=document.getElementById("products");
  if(!container) return;
  container.replaceChildren();

  if(!filtered.length){
   const empty=document.createElement("div");
   empty.className="no-products";
   empty.textContent="Produk tidak ditemukan pada kategori ini.";
   container.appendChild(empty);
   return;
  }

  filtered.forEach(p=>{
    const card=document.createElement("div");
    card.className="card";

  const img = document.createElement("img");
  img.src = safeImage(p.img) || "https://placehold.co/400x300?text=Ga'deku";
  img.alt = p.name;

  img.addEventListener('error', function(){
    img.src = "https://placehold.co/400x300?text=Ga'deku";
  });

    const info=document.createElement("div");
    info.className="card-info";

    const name=document.createElement("h3");
    name.textContent = p.name;

    const price=document.createElement("div");
    price.className="price";
    price.textContent = rupiah(p.price);

    const stock=document.createElement("div");
    stock.className="stock";
    stock.textContent = "Stok: " + p.stock;

     const btn=document.createElement("button");
     btn.textContent = p.stock <= 0 ? "Stok Habis" : '+ Tambah ke Cart';
     btn.disabled = p.stock <= 0;
     btn.classList.add('add-animate');
     btn.addEventListener("click", () => {
   btn.classList.remove('add-animate');
   void btn.offsetWidth;
   btn.classList.add('add-animate');
   addToCart(p.id);
  });

    info.append(name, price, stock, btn);
    card.append(img, info);

    card.addEventListener("click", (e)=>{
     if(e.target.tagName==="BUTTON")return;
     showProductDetail(p);
    });

    container.appendChild(card);
  });
}

function showProductDetail(product){
  window.location.href = 'product.html?id=' + product.id;
}

function closeProductDetail(){
  document.getElementById("detailModal").style.display = "none";
}

/* CART */

function addToCart(id){
  const product=products.find(p=>p.id===id);
  if(!product||product.stock<=0)return alert("Stok habis!");

  const item=cart.find(i=>i.id===id);

  if(item){
   if(item.qty>=product.stock)return alert("Stok tidak mencukupi!");
   item.qty++;
  }else{
   cart.push({...product,qty:1});
  }

  saveData();
  renderCart();
  showAddModal(product);
}

function changeQty(id,amount){
  const item=cart.find(i=>i.id===id);
  const product=products.find(p=>p.id===id);
  if(!item)return;

  if(amount>0&&(!product||item.qty>=product.stock))
   return alert("Stok tidak mencukupi!");

  item.qty+=amount;
  if(item.qty<=0)cart=cart.filter(i=>i.id!==id);

  saveData();
  renderCart();
}

function removeItem(id){
  cart=cart.filter(i=>i.id!==id);
  saveData();
  renderCart();
}

function renderCart(){
  if(!document.getElementById("cartCount")) return;
  const count=cart.reduce((s,i)=>s+i.qty,0);
  const subtotal=cart.reduce((s,i)=>s+i.price*i.qty,0);
  const shipping=count>0?Number(settings.shipping):0;

  document.getElementById("cartCount").textContent=count;

  document.getElementById("cartItems").innerHTML=cart.length?
  cart.map(i=>`
  <div class="cart-item">
   <img src="${safeImage(i.img)}">
   <div class="item-info">
    <h4>${i.name}</h4>
    <b>${rupiah(i.price)}</b>
    <div class="qty">
         <button onclick="changeQty(${i.id},-1)">−</button>
         <span>${i.qty}</span>
         <button class="add-animate" onclick="changeQty(${i.id},1)">+</button>
    </div>
   </div>
   <button class="remove" onclick="removeItem(${i.id})">Hapus</button>
  </div>
  `).join(""):'<div class="empty">🛒<h3>Cart masih kosong</h3><p>Yuk mulai belanja!</p></div>';

  document.getElementById("totalSection").style.display=count?"block":"none";
  document.getElementById("subtotal").textContent=rupiah(subtotal);
  document.getElementById("shipping").textContent=rupiah(shipping);
  document.getElementById("grandTotal").textContent=rupiah(subtotal+shipping);
}

function openCart(){document.getElementById("overlay").style.display="flex"}
function closeCart(){document.getElementById("overlay").style.display="none"}

let addModalTimer;

function showAddModal(product){
  let modal=document.getElementById("addModal");
  if(!modal){
   modal=document.createElement("div");
   modal.id="addModal";
   modal.className="modal add-modal";
   modal.innerHTML=`
    <div class="modal-box">
     <div class="modal-head">
      <h3>Terima Kasih!</h3>
      <button class="close" onclick="closeAddModal()">×</button>
     </div>
     <div class="add-modal-icon">✓</div>
     <p style="color:#666;margin:12px 0 0;text-align:center">
      Produk <b>${escapeHTML(product.name)}</b> berhasil ditambahkan ke keranjang belanja.
     </p>
     <div class="actions">
      <button class="btn primary" style="width:100%" onclick="closeAddModal()">Tambah Lagi</button>
     </div>
    </div>
   `;
   modal.addEventListener("click",e=>{
    if(e.target===modal)closeAddModal();
   });
   document.body.appendChild(modal);
  }
  modal.classList.remove("hide");
  void modal.offsetWidth;
  modal.classList.add("show");
  clearTimeout(addModalTimer);
  addModalTimer=setTimeout(()=>{
   closeAddModal();
  },3000);
}

function closeAddModal(){
  const modal=document.getElementById("addModal");
  if(!modal)return;
  modal.classList.remove("show");
  modal.classList.add("hide");
  clearTimeout(addModalTimer);
  addModalTimer=setTimeout(()=>{
   if(modal.parentElement)modal.parentElement.removeChild(modal);
   modal.classList.remove("hide");
  },400);
}

function outsideClose(e){
 if(e.target.id==="overlay")closeCart();
}

/* CHECKOUT */

function checkout(){
 if(!cart.length)return alert("Cart masih kosong!");
 closeCart();
 document.getElementById("checkoutModal").style.display="flex";
}

function closeCheckoutModal(){
 document.getElementById("checkoutModal").style.display="none";
}

function confirmCheckout(){
 const name=document.getElementById("customerName").value.trim();
 const phone=document.getElementById("customerPhone").value.trim();
 const address=document.getElementById("customerAddress").value.trim();
 const payment=document.getElementById("paymentMethod").value;

 if(!name||!phone||!address)return alert("Lengkapi data!");

 for(const item of cart){
  const p=products.find(x=>x.id===item.id);
  if(!p||p.stock<item.qty)return alert("Stok tidak mencukupi: "+item.name);
 }

 const subtotal=cart.reduce((s,i)=>s+i.price*i.qty,0);
 const shipping=Number(settings.shipping);

 const order={
  id:"ORD-"+Date.now(),
  customer:name,phone,address,payment,
  items:cart.map(i=>({...i})),
  subtotal,shipping,total:subtotal+shipping,
  status:"Menunggu",
  date:new Date().toLocaleString("id-ID")
 };

 orders.unshift(order);
 cart=[];

 saveData();
 renderCart();
 closeCheckoutModal();

 ["customerName","customerPhone","customerAddress"].forEach(id=>{
  document.getElementById(id).value="";
 });

 alert("Pesanan berhasil dibuat!\nNomor: "+order.id+
 "\nTotal: "+rupiah(order.total));
}

/* ADMIN LOGIN - now handled by auth.js */

/* INITIALIZATION */

function init(){
 if(CURRENT_USER==="true"){
  normalizeCategorySelection();
  const loginScreen=document.getElementById("loginScreen");
  if(loginScreen) loginScreen.style.display="none";
  loadProductsFromAPI().then(function(resolve){
     if(document.getElementById("categories")) renderCategories();
     if(document.getElementById("products")) renderProducts();
     if(document.getElementById("cartItems")) renderCart();
  }).catch(function(error){
     console.error('Error memuat produk:', error);
     if(document.getElementById("categories")) renderCategories();
     if(document.getElementById("products")) renderProducts();
     if(document.getElementById("cartItems")) renderCart();
  });

  if(document.querySelector('.hero')){
     document.querySelector(".hero h1").textContent=
     "Belanja Lammoro di "+settings.name+"!"

     document.querySelector("#storeHeader .logo").textContent=
     settings.name+"."
  }

  if(sessionStorage.getItem("Ga'deku_admin")==="true" && document.getElementById("admin")){
     const header=document.getElementById("storeHeader");
     const store=document.getElementById("store");
     if(header) header.style.display="none";
     if(store) store.style.display="none";
     document.getElementById("admin").style.display="block";
     checkAdminAuth();
     renderAdmin();
   }
 }
}

init();
