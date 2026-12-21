// Preferences belong to this device. No AudioContext before an explicit gesture.
let ctx;
export const preference = (key) =>
  localStorage.getItem("effect-" + key) === "1";
function motion() {
  document.documentElement.classList.toggle("leftHanded", preference("left"));
  document.documentElement.classList.toggle("calm", preference("calm"));
}
motion();
export function setPreference(key, enabled) {
  localStorage.setItem("effect-" + key, enabled ? "1" : "0");
  if (key === "calm" || key === "left") motion();
  if (key === "sound" && enabled) playCue("coin");
  if (key === "haptic" && enabled) navigator.vibrate?.(18);
}
export function armAudio() {
  if (!preference("sound") || !window.AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  } catch {}
}
const cues = {
  dart: [176, 93],
  bull: [560, 840],
  max: [392, 494, 587, 784],
  coin: [986, 1318],
  chest: [349, 440, 523, 659, 1047],
  win: [440, 554, 659, 880],
};
export function playCue(name) {
  if (preference("haptic") && navigator.vibrate)
    navigator.vibrate(name === "dart" ? 14 : [18, 36, 26]);
  if (!preference("sound")) return;
  armAudio();
  if (!ctx) return;
  const short = name === "dart";
  cues[name].forEach((freq, i) => {
    const at = ctx.currentTime + i * (short ? 0.011 : 0.073);
    const length = short ? 0.068 : 0.26;
    const node = ctx.createOscillator(),
      gain = ctx.createGain();
    node.type = short ? "triangle" : "sine";
    node.frequency.setValueAtTime(freq, at);
    if (short) node.frequency.exponentialRampToValueAtTime(45, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.085, at + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    node.connect(gain);
    gain.connect(ctx.destination);
    node.start(at);
    node.stop(at + length + 0.01);
  });
}
