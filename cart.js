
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

  const q=document.getElementById("search").value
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

/* ADMIN LOGIN */

function showAdminLogin(){
 document.getElementById("storeHeader").style.display="none";
 document.getElementById("store").style.display="none";
 document.getElementById("loginScreen").style.display="flex";
 document.getElementById("loginError").textContent="";
}

function login(){
 const user=document.getElementById("username").value;
 const pass=document.getElementById("password").value;

 if(user==="admin"&&pass==="admin123"){
  sessionStorage.setItem("Ga'deku_admin","true");
  document.getElementById("loginScreen").style.display="none";
  document.getElementById("admin").style.display="block";
  renderAdmin();
 }else{
  document.getElementById("loginError").textContent="Username atau password salah!";
 }
}

function logout(){
 sessionStorage.removeItem("Ga'deku_admin");
 sessionStorage.removeItem("Ga'deku_user");
  document.getElementById("admin").style.display="none";
  document.getElementById("loginScreen").style.display="none";
  document.getElementById("storeHeader").style.display="flex";
  document.getElementById("store").style.display="block";
  renderCategories();
  renderProducts();
  renderCart();
  document.getElementById("cartCount").textContent=0;
 }

function backToStore(){
  document.getElementById("loginScreen").style.display="none";
  document.getElementById("admin").style.display="none";
  document.getElementById("storeHeader").style.display="flex";
  document.getElementById("store").style.display="block";
  renderCategories();
  renderProducts();
  renderCart();
 }

/* ADMIN AUTH CHECK - redirect to homepage if not admin */
function checkAdminAuth(){
  if(sessionStorage.getItem("Ga'deku_admin")!=="true"){
    window.location.href="index.html";
    return false;
  }
  return true;
}

/* ADMIN NAVIGATION */

function adminPage(page,btn){
  if(!checkAdminAuth()) return;
  document.querySelectorAll(".admin-section").forEach(s=>s.classList.remove("active"));
  document.getElementById(page).classList.add("active");

  document.querySelectorAll(".sidebar button").forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");

  const titles={
   dashboard:"Dashboard",
   productsAdmin:"Manajemen Produk",
   ordersAdmin:"Manajemen Pesanan",
   settingsAdmin:"Pengaturan"
  };

  document.getElementById("adminTitle").textContent=titles[page];
  renderAdmin();
 }

/* ADMIN DASHBOARD */

function renderAdmin(){
 document.getElementById("statProducts").textContent=products.length;
 document.getElementById("statOrders").textContent=orders.length;

 const revenue=orders.filter(o=>o.status!=="Dibatalkan")
  .reduce((s,o)=>s+o.total,0);

 document.getElementById("statRevenue").textContent=rupiah(revenue);
 document.getElementById("statPending").textContent=
  orders.filter(o=>o.status==="Menunggu").length;

 document.getElementById("recentOrders").innerHTML=
 orders.slice(0,5).map(o=>`
 <tr>
  <td>${o.id}</td><td>${o.customer}</td>
  <td>${rupiah(o.total)}</td>
  <td><span class="badge ${statusClass(o.status)}">${o.status}</span></td>
 </tr>
 `).join("")||'<tr><td colspan="4">Belum ada pesanan.</td></tr>';

 renderAdminProducts();
 renderAdminOrders();

 document.getElementById("shopName").value=settings.name;
 document.getElementById("shippingSetting").value=settings.shipping;
}

/* PRODUCT CRUD */

function renderAdminProducts(){
 document.getElementById("adminProducts").innerHTML=
 products.map(p=>`
 <tr>
  <td><img src="${safeImage(p.img)}"> ${p.name}</td>
  <td>${rupiah(p.price)}</td><td>${p.cat}</td><td>${p.stock}</td>
  <td>
   <div class="actions">
    <button class="gray" onclick="editProduct(${p.id})">Edit</button>
    <button class="danger" onclick="deleteProduct(${p.id})">Hapus</button>
   </div>
  </td>
 </tr>
 `).join("")||'<tr><td colspan="5">Belum ada produk.</td></tr>';
}

function openProductModal(){
  document.getElementById("editId").value="";
  document.getElementById("productModalTitle").textContent="Tambah Produk";

  ["pName","pPrice","pStock","pCat","pImg"].forEach(id=>{
   document.getElementById(id).value="";
  });

  document.getElementById("categorySuggestions").innerHTML=
  getCategories().filter(c=>c!=="Semua")
  .map(c=>`<option value="${escapeHTML(c)}"></option>`).join("");

  document.getElementById("productModal").style.display="flex";
}

function closeProductModal(){
 document.getElementById("productModal").style.display="none";
}

function editProduct(id){
 const p=products.find(x=>x.id===id);
 if(!p)return;

 document.getElementById("editId").value=p.id;
 document.getElementById("productModalTitle").textContent="Edit Produk";
 document.getElementById("pName").value=p.name;
 document.getElementById("pPrice").value=p.price;
 document.getElementById("pStock").value=p.stock;
 document.getElementById("pCat").value=p.cat;
 document.getElementById("pImg").value=p.img;

  document.getElementById("categorySuggestions").innerHTML=
  getCategories().filter(c=>c!=="Semua")
  .map(c=>`<option value="${escapeHTML(c)}"></option>`).join("");

  document.getElementById("productModal").style.display="flex";
}

function escapeHTML(str){
 return String(str).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 })[c]);
}

function saveProduct(){
 const id=document.getElementById("editId").value;
 const name=document.getElementById("pName").value.trim();
 const price=Number(document.getElementById("pPrice").value);
 const stock=Number(document.getElementById("pStock").value);
 const cat=document.getElementById("pCat").value.trim();
 const img=document.getElementById("pImg").value.trim();

 if(!name||!cat||!img||!Number.isFinite(price)||price<=0||
 !Number.isInteger(stock)||stock<0){
  return alert("Isi data produk dengan benar!");
 }

 if(!/^https?:\/\//i.test(img))
  return alert("URL gambar harus menggunakan http:// atau https://");

 if(id){
  const index=products.findIndex(p=>p.id===Number(id));
  if(index<0)return;
  products[index]={...products[index],name,price,stock,cat,img};
 }else{
  products.push({id:Date.now(),name,price,stock,cat,img});
 }

 /*
   IMPORTANT:
   Rebuild category buttons after every product mutation.
   If the active category no longer exists, switch to Semua.
 */

 normalizeCategorySelection();
 saveData();
 renderCategories();
 renderProducts();
 renderCart();
 renderAdmin();

 closeProductModal();
 alert("Produk berhasil disimpan!");
}

function deleteProduct(id){
 const p=products.find(x=>x.id===id);
 if(!p)return;

 if(!confirm("Hapus produk "+p.name+"?"))return;

 products=products.filter(x=>x.id!==id);
 cart=cart.filter(x=>x.id!==id);

 normalizeCategorySelection();
 saveData();

 renderCategories();
 renderProducts();
 renderCart();
 renderAdmin();
}

/* ORDER MANAGEMENT */

function statusClass(status){
 if(status==="Selesai"||status==="Diproses")return "processed";
 if(status==="Dibatalkan")return "cancelled";
 return "pending";
}

function renderAdminOrders(){
 document.getElementById("adminOrders").innerHTML=
 orders.map(o=>`
 <tr>
  <td>${o.id}<br><small>${o.date}</small></td>
  <td>${o.customer}<br><small>${o.phone}</small></td>
  <td>${o.items.map(i=>escapeHTML(i.name)+" x"+i.qty).join("<br>")}</td>
  <td>${rupiah(o.total)}<br><small>${o.payment}</small></td>
  <td><span class="badge ${statusClass(o.status)}">${o.status}</span></td>
  <td>
   <select onchange="updateOrderStatus('${o.id}',this.value)">
    <option value="Menunggu" ${o.status==="Menunggu"?"selected":""}>Menunggu</option>
    <option value="Diproses" ${o.status==="Diproses"?"selected":""}>Diproses</option>
    <option value="Selesai" ${o.status==="Selesai"?"selected":""}>Selesai</option>
    <option value="Dibatalkan" ${o.status==="Dibatalkan"?"selected":""}>Dibatalkan</option>
   </select>
  </td>
 </tr>
 `).join("")||'<tr><td colspan="6">Belum ada pesanan.</td></tr>';
}

function updateOrderStatus(id,status){
 const order=orders.find(o=>o.id===id);
 if(!order)return;

 const old=order.status;

 if(old==="Dibatalkan"&&status!=="Dibatalkan"){
  for(const item of order.items){
   const p=products.find(x=>x.id===item.id);
   if(!p||p.stock<item.qty){
    alert("Stok tidak mencukupi!");
    renderAdmin();
    return;
   }
  }

  order.items.forEach(item=>{
   products.find(x=>x.id===item.id).stock-=item.qty;
  });
 }

 if(old!=="Dibatalkan"&&status==="Dibatalkan"){
  if(!confirm("Batalkan pesanan dan kembalikan stok?")){
   renderAdmin();
   return;
  }

  order.items.forEach(item=>{
   const p=products.find(x=>x.id===item.id);
   if(p)p.stock+=item.qty;
  });
 }

 order.status=status;

 saveData();
 renderAdmin();
 renderProducts();
 alert("Status pesanan berhasil diperbarui!");
}

/* SETTINGS */

function saveSettings(){
 const name=document.getElementById("shopName").value.trim();
 const shipping=Number(document.getElementById("shippingSetting").value);

 if(!name||!Number.isFinite(shipping)||shipping<0)
  return alert("Pengaturan tidak valid!");

 settings={name,shipping};
 saveData();
 renderCart();

 document.querySelector(".hero h1").textContent="Belanja Mudah di "+name+"!";
 document.querySelector("#storeHeader .logo").textContent=name+".";

 alert("Pengaturan berhasil disimpan!");
}

/* AUTH CHECK */

const CURRENT_USER=sessionStorage.getItem("Ga'deku_user");

if(!CURRENT_USER){
 document.getElementById("loginScreen").style.display="flex";
 document.getElementById("store").style.display="none";
 document.getElementById("storeHeader").style.display="none";
}

document.addEventListener('DOMContentLoaded',function(){
 const user=sessionStorage.getItem("Ga'deku_user");
 if(user==="true"){
  document.getElementById("loginScreen").style.display="none";
  document.getElementById("store").style.display="block";
  document.getElementById("storeHeader").style.display="flex";
 }
});

/* INITIALIZATION */

function init(){
 if(CURRENT_USER==="true"){
  normalizeCategorySelection();
  loadProductsFromAPI().then(function(resolve){
     renderCategories();
     renderProducts();
     renderCart();
  }).catch(function(error){
     console.error('Error memuat produk:', error);
     renderCategories();
     renderProducts();
     renderCart();
  });

  document.querySelector(".hero h1").textContent=
  "Belanja Lammoro di "+settings.name+"!"

  document.querySelector("#storeHeader .logo").textContent=
  settings.name+"."

   if(sessionStorage.getItem("Ga'deku_admin")==="true"){
    document.getElementById("storeHeader").style.display="none";
    document.getElementById("store").style.display="none";
    document.getElementById("admin").style.display="block";
    checkAdminAuth();
    renderAdmin();
  }
 }
}

init();
