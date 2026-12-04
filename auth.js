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

  if(!btn) return; // btn not found

  btn.textContent='Sedang memproses...';
  btn.disabled=true;

  setTimeout(()=>{ 
  if(phone==='admin'&&password==='admin123'){
    sessionStorage.setItem("Ga'deku_admin","true");
    sessionStorage.setItem("Ga'deku_user","true");
    btn.textContent='Masuk';
    btn.disabled=false;
    document.getElementById('loginScreen').style.display='none';
    document.getElementById('admin').style.display='block';
    if(typeof renderAdmin==='function') renderAdmin();
window.location.href='index.html';
    }else if(phone==='08123456789'&&password==='pass123'){
     sessionStorage.setItem("Ga'deku_user","true");
     btn.textContent='Masuk';
     btn.disabled=false;
     window.location.href='index.html';
   }else{
    btn.textContent='Masuk';
    btn.disabled=false;
    showError('authError','Nomor handphone atau password salah!');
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

document.addEventListener('DOMContentLoaded',function(){
  const user=sessionStorage.getItem("Ga'deku_user");
  if(user==="true"){
   if(window.location.pathname.includes('login')||window.location.pathname.includes('signup')){
    window.location.href='index.html';
   }
  }
});