function togglePassword(id){
 const input=document.getElementById(id);
 const type=input.getAttribute('type')==='password'?'text':'password';
 input.setAttribute('type',type);
 const btn=input.parentElement.querySelector('.toggle-password');
 if(btn){
  btn.textContent=type==='password'?'🙈':'👁';
  btn.setAttribute('aria-label',type==='password'?'Tampilkan password':'Sembunyikan password');
 }
}

function checkPasswordStrength(password){
 const strength=document.getElementById('passwordStrength');
 if(!password){
  strength.className='password-strength';
  return;
 }
 let score=0;
 if(password.length>=6)score++;
 if(password.length>=10)score++;
 if(/[A-Z]/.test(password))score++;
 if(/[0-9]/.test(password))score++;
 if(/[^a-zA-Z0-9]/.test(password))score++;
 const levels=['weak','medium','strong'];
 const level=score>=4?'strong':score>=2?'medium':'weak';
 strength.className='password-strength '+level;
}

function showError(id,message){
 const errorEl=document.getElementById(id);
 errorEl.textContent=message;
 errorEl.classList.add('show');
 setTimeout(()=>errorEl.classList.remove('show'),3000);
}

function handleLogin(event){
  event.preventDefault();
  const phone=document.getElementById('phone').value.trim();
  const password=document.getElementById('password').value;
  const btn=document.getElementById('loginBtn');

  if(!btn) return;

  btn.textContent='Sedang memproses...';
  btn.disabled=true;

  setTimeout(()=>{ 
  if(phone==='admin'&&password==='admin123'){
    sessionStorage.setItem("Ga'deku_admin","true");
    sessionStorage.setItem("Ga'deku_user","true");
    btn.textContent='Masuk';
    btn.disabled=false;
    const loginScreen=document.getElementById('loginScreen');
    if(loginScreen) loginScreen.style.display='none';
    window.location.href='admin.html';
    }else if(phone==='08123456789'&&password==='pass123'){
     sessionStorage.setItem("Ga'deku_user","true");
     btn.textContent='Masuk';
     btn.disabled=false;
     window.location.href='index.html';
 }else{
      let users=[];
      try{
        users=JSON.parse(localStorage.getItem("Ga'deku_users")||"[]");
      }catch(e){}
      const user=users.find(u=>u.phone===phone && u.password===password);
      if(user){
        sessionStorage.setItem("Ga'deku_user","true");
        btn.textContent='Masuk';
        btn.disabled=false;
        const loginScreen=document.getElementById('loginScreen');
        if(loginScreen) loginScreen.style.display='none';
        window.location.href='index.html';
      }else{
        btn.textContent='Masuk';
        btn.disabled=false;
        showError('authError','Nomor handphone atau password salah!');
      }
    }
  },1000);
 }

function handleSignup(event){
 event.preventDefault();
 const name=document.getElementById('name').value.trim();
 const phone=document.getElementById('phone').value.trim();
 const password=document.getElementById('password').value;
 const confirmPassword=document.getElementById('confirmPassword').value;
 const btn=document.getElementById('signupBtn');

 btn.textContent='Membuat akun...';
 btn.disabled=true;

 setTimeout(()=>{
  if(password!==confirmPassword){
   btn.textContent='Daftar';
   btn.disabled=false;
   showError('authError','Password tidak sesuai!');
   return;
  }
  if(password.length<6){
   btn.textContent='Daftar';
   btn.disabled=false;
   showError('authError','Password minimal 6 karakter!');
   return;
  }

  const users=JSON.parse(localStorage.getItem("Ga'deku_users")||"[]");
  if(users.some(u=>u.phone===phone)){
   btn.textContent='Daftar';
   btn.disabled=false;
   showError('authError','Nomor handphone sudah terdaftar!');
   return;
  }

  users.push({name,phone,password});
  localStorage.setItem("Ga'deku_users",JSON.stringify(users));

  sessionStorage.setItem("Ga'deku_user","true");
  btn.textContent='Daftar';
  btn.disabled=false;
   showError('authError','Akun berhasil dibuat! Silakan masuk.');
  },1200);
}

function socialLogin(platform){
 alert('Login '+platform+' akan segera hadir!');
}

function showAdminLogin(){
 const header=document.getElementById("storeHeader");
 const store=document.getElementById("store");
 if(header) header.style.display="none";
 if(store) store.style.display="none";
 const loginScreen=document.getElementById("loginScreen");
 const loginError=document.getElementById("loginError");
 if(loginScreen) loginScreen.style.display="flex";
 if(loginError) loginError.textContent="";
}

function logout(){
 sessionStorage.removeItem("Ga'deku_admin");
 sessionStorage.removeItem("Ga'deku_user");
 window.location.href='index.html';
}

function backToStore(){
 if(document.getElementById("store")){
  document.getElementById("storeHeader").style.display="flex";
  document.getElementById("store").style.display="block";
 }
 window.location.href='index.html';
}

function checkAdminAuth(){
 if(sessionStorage.getItem("Ga'deku_admin")!=="true"){
   window.location.href="index.html";
   return false;
 }
 return true;
}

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

function saveSettings(){
  const name=document.getElementById("shopName").value.trim();
  const shipping=Number(document.getElementById("shippingSetting").value);

  if(!name||!Number.isFinite(shipping)||shipping<0)
   return alert("Pengaturan tidak valid!");

   settings={name,shipping};
   saveData();
   renderCart();

  if(document.querySelector('.hero')){
     document.querySelector(".hero h1").textContent="Belanja Mudah di "+name+"!";
     document.querySelector("#storeHeader .logo").textContent=name+".";
  }

   alert("Pengaturan berhasil disimpan!");
}