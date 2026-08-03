// True binnen de Capacitor-schil (iOS/Android), false in de browser.
// Compile-safe zonder @capacitor/core: leest het globale window.Capacitor-object
// dat de native runtime injecteert, in plaats van de package te importeren. Zo
// blijft de web-bundle vrij van Capacitor-code en verandert het webgedrag nooit.
export const isNative = window.Capacitor?.isNativePlatform?.() ?? false

// Custom URL-scheme waarvoor de native app zich registreert. Magic-link mails
// keren via dit deep link terug ín de app i.p.v. in de systeembrowser.
// Moet gelijk zijn aan de appId in capacitor.config.json.
export const AUTH_CALLBACK_HOST = 'login-callback'

// Bouwt de redirect-URL voor de magic link, afhankelijk van het platform.
// - Web:    <origin>/<pad>                                  (ongewijzigd)
// - Native: nl.vroompies.plat://login-callback?next=/<pad>  (custom scheme;
//           DeepLinkHandler vangt 'm op en wisselt de code in voor een sessie)
export function authRedirect(pad = '') {
  if (isNative) {
    return `nl.vroompies.plat://${AUTH_CALLBACK_HOST}?next=/${pad}`
  }
  return `${window.location.origin}/${pad}`
}
