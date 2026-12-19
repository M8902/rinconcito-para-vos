(function(){
  'use strict';
  // Atlas hecho a partir de los seis logos originales aprobados.
  // Los fragmentos son texto base64, asi GitHub Pages puede servirlos sin transformar archivos binarios.
  async function mount(){
    const arcade=document.getElementById('juegos');
    if(!arcade)return;
    try{
      const urls=[0,1,2,3].map(i=>'./assets/approved-logos-part'+i+'.txt?v=20261219-k');
      const parts=await Promise.all(urls.map(async url=>{
        const response=await fetch(url,{cache:'force-cache'});
        if(!response.ok)throw new Error('Logo no disponible: '+url);
        return response.text();
      }));
      const encoded=parts.join('').trim();
      if(encoded.length!==11272)throw new Error('El atlas de logos esta incompleto');
      const binary=atob(encoded);
      if(binary.length!==8454)throw new Error('No se pudo decodificar el atlas de logos');
      const bytes=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
      const objectUrl=URL.createObjectURL(new Blob([bytes],{type:'image/avif'}));
      const img=new Image();
      img.onload=()=>{
        arcade.style.setProperty('--approved-logos-image','url("'+objectUrl+'")');
        arcade.classList.add('logos-ready');
      };
      img.onerror=()=>{
        URL.revokeObjectURL(objectUrl);
        console.warn('No se pudo mostrar el atlas AVIF; quedan los logos de respaldo.');
      };
      img.src=objectUrl;
      window.addEventListener('pagehide',()=>URL.revokeObjectURL(objectUrl),{once:true});
    }catch(error){
      console.warn('No se pudo cargar el arte original de los juegos:',error);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();