'use strict';
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

const boton = document.querySelector('#instalar'), ayuda = document.querySelector('#ayuda');
let aviso = null;
const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const esApple = /iphone|ipad|ipod/i.test(navigator.userAgent);
const esAndroid = /android/i.test(navigator.userAgent);
boton.hidden = instalada || !(esApple || esAndroid);

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; boton.hidden = false; });
window.addEventListener('appinstalled', () => { boton.hidden = true; ayuda.textContent = ''; });

boton.addEventListener('click', async () => {
  if (aviso) { aviso.prompt(); await aviso.userChoice; aviso = null; return; }
  ayuda.textContent = esApple
    ? 'En iPhone: pulsa Compartir y después "Añadir a pantalla de inicio".'
    : esAndroid
      ? 'En Android: abre el menú ⋮ del navegador y pulsa "Instalar aplicación" o "Añadir a pantalla de inicio".'
      : 'Busca el icono de instalar en la barra de direcciones.';
});
