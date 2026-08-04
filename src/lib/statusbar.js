import { isNative } from './native'

// Zet de statusbalk op donkere tekst (Style.Light — ondanks de naam bedoeld
// voor lichte achtergronden, zie @capacitor/status-bar-definities) zodat de
// systeemtekst leesbaar blijft op de lichte perkament-achtergrond van de app.
// No-op in de browser: @capacitor/status-bar bestaat daar niet en het
// webgedrag blijft ongewijzigd (net als DeepLinkHandler.jsx).
export async function stelStatusBalkIn() {
  if (!isNative) return
  const { StatusBar, Style } = await import('@capacitor/status-bar')
  await StatusBar.setStyle({ style: Style.Light })
}
