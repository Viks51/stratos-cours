// Anime un schema SVG dont les elements portent data-etape="1", "2"...
// Le texte de chaque etape vient de la liste <ol> placee sous le SVG. Sans ce
// script, la page montre le schema complet et la liste : rien n'est perdu.
;(() => {
  const PAUSE = 4000
  const equipes = new Map() // bloc -> ce qui le remet dans l'etat du HTML d'origine

  function equiper(bloc) {
    if (equipes.has(bloc)) return
    const cadre = bloc.querySelector(".schema-anime-dessin")
    const liste = bloc.querySelector("ol")
    const textes = [...liste.children].map((li) => li.innerHTML)
    const groupes = [...bloc.querySelectorAll("g[data-etape]")]
    const n = textes.length
    const mot = bloc.dataset.mot || "Étape" // « Point » pour des points de risque
    const debut = bloc.dataset.bouton || "Construire"
    let etape = 0 // 0 = schema complet, au repos
    let minuteur = null
    liste.hidden = true

    const zone = document.createElement("div")
    zone.className = "schema-anime-texte"
    zone.setAttribute("aria-live", "polite")
    const barre = document.createElement("div")
    barre.className = "schema-anime-barre"
    const bouton = (texte, action, principal) => {
      const b = document.createElement("button")
      b.type = "button"
      b.textContent = texte
      if (principal) b.className = "principal"
      b.addEventListener("click", action)
      barre.append(b)
      return b
    }
    const arreter = () => { clearInterval(minuteur); minuteur = null }
    const aller = (k) => { etape = Math.max(0, Math.min(n, k)); afficher() }

    const bSuivant = bouton(debut, () => { arreter(); aller(etape + 1) }, true)
    const bAvant = bouton("Précédent", () => { arreter(); aller(etape - 1) })
    const bLecture = bouton("Lecture", () => {
      if (minuteur) { arreter(); afficher(); return }
      aller(etape === n ? 1 : etape + 1)
      minuteur = setInterval(() => {
        if (!bloc.isConnected || etape >= n) { arreter(); if (bloc.isConnected) afficher(); return }
        aller(etape + 1)
      }, PAUSE)
      afficher()
    })
    const bTout = bouton("Tout afficher", () => { arreter(); aller(0) })
    const compteur = document.createElement("span")
    compteur.className = "schema-anime-compteur"
    barre.append(compteur)

    function afficher() {
      for (const g of groupes) {
        const k = Number(g.dataset.etape)
        g.classList.toggle("cache", etape > 0 && k > etape)
        g.classList.toggle("courant", etape > 0 && k === etape)
      }
      zone.innerHTML = "<p></p>"
      zone.firstChild.innerHTML = etape ? textes[etape - 1] : bloc.dataset.accueil || ""
      compteur.textContent = etape ? `${mot} ${etape} sur ${n}` : `${n} ${mot.toLowerCase()}s`
      bSuivant.textContent = etape ? "Suivant" : debut
      bSuivant.disabled = etape === n
      bAvant.disabled = etape <= 1
      bTout.disabled = etape === 0
      bLecture.textContent = minuteur ? "Pause" : "Lecture"
      // Sur mobile le dessin defile : amener l'etape courante a l'ecran.
      if (etape && cadre.scrollWidth > cadre.clientWidth) {
        const c = cadre.getBoundingClientRect()
        const g = groupes.filter((x) => Number(x.dataset.etape) === etape).pop()
        if (g) {
          const r = g.getBoundingClientRect()
          cadre.scrollTo({ left: cadre.scrollLeft + r.left + r.width / 2 - c.left - c.width / 2, behavior: "smooth" })
        }
      }
    }
    liste.before(zone, barre)
    afficher()
    equipes.set(bloc, () => {
      arreter()
      zone.remove()
      barre.remove()
      liste.hidden = false
      for (const g of groupes) g.classList.remove("cache", "courant")
    })
  }

  const demarrer = () => document.querySelectorAll(".schema-anime").forEach(equiper)
  // Quartz change de page sans recharger, en transformant la page en place : un
  // bloc peut servir au schema de la page suivante. On rend donc le HTML
  // d'origine avant le depart (« prenav »), et on equipe a l'arrivee (« nav »).
  document.addEventListener("prenav", () => {
    for (const defaire of equipes.values()) defaire()
    equipes.clear()
  })
  document.addEventListener("nav", demarrer)
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer)
  else demarrer()
})()
