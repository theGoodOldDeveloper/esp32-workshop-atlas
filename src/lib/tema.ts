/** A korábbi oldal kulcsa, így a látogatók mentett választása megmarad. */
export const TEMA_KULCS = "atlas.theme";
/** Az első kirajzolás előtt fut: a sötét az alap, a mentett választás felülírja. */
export const temaSzkript = `(function(){try{var t=localStorage.getItem("${TEMA_KULCS}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
