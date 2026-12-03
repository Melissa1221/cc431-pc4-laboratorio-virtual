// ============================================================
// camara-prueba.js — reemplaza la camara por un video (para probar)
// ------------------------------------------------------------
// Igual que el camera-mock.js de la demo del curso: si la URL trae
// ?prueba=<video>, getUserMedia devuelve el stream de ese video en vez
// de la camara. Sirve para probar el AR en una PC sin webcam y para
// grabar el video demo. Ejemplo: ar.html?prueba=prueba/mock-camara.mp4
// ============================================================
export function usarVideoComoCamara(url) {
  navigator.mediaDevices.getUserMedia = () =>
    new Promise((ok) => {
      const video = document.createElement('video');
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.oncanplay = () => {
        video.play();
        ok(video.captureStream());
      };
    });
}
