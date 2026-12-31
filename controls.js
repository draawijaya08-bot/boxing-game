export const punches=['W','Q','E','R']
export const keyFor=k=>({J:'W',K:'Q',U:'E',I:'R',S:' '}[k]||k)
export function readiness(solo){
 let local=false,remote=solo
 return {
  confirm(){local=true},
  receive(){remote=true},
  get ready(){return local&&remote},
  get local(){return local}
 }
}
