/**
 * HU06-E2: un tono corto acompaña al veredicto. Agudo si está autorizado,
 * grave si no. Si el navegador no deja sonar, el veredicto se lee igual.
 */
export function sonar(autorizado: boolean): void {
  try {
    const ctx = new AudioContext();
    const oscilador = ctx.createOscillator();
    const volumen = ctx.createGain();
    oscilador.frequency.value = autorizado ? 880 : 220;
    volumen.gain.value = 0.15;
    oscilador.connect(volumen).connect(ctx.destination);
    oscilador.start();
    oscilador.stop(ctx.currentTime + (autorizado ? 0.15 : 0.4));
    oscilador.onended = () => void ctx.close();
  } catch {
    // Sin audio disponible.
  }
}
