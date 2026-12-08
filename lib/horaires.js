// Calcule si une station est ouverte maintenant, à partir des horaires de l'API


// Heure actuelle en France, quel que soit le fuseau du visiteur
function maintenantEnFrance(date) {
  const parties = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const val = (type) => parties.find((p) => p.type === type)?.value;
  const jour = val('weekday');
  return {
    jour: jour.charAt(0).toUpperCase() + jour.slice(1),
    minutes: Number(val('hour')) * 60 + Number(val('minute')),
  };
}

const enMinutes = (h) => {
  const [hh, mm] = h.split('.').map(Number);
  return hh * 60 + mm;
};

// Renvoie { ouvert: true | false | null, texte }
// null = horaires non renseignés par la station
export function statutOuverture(station, date = new Date()) {
  const { horaires } = station;
  const { jour, minutes } = maintenantEnFrance(date);
  const aujourdHui = horaires?.find((j) => j.jour === jour);

  if (aujourdHui?.ferme) {
    return station.h24
      ? { ouvert: true, texte: 'Automate 24h/24' }
      : { ouvert: false, texte: "Fermé aujourd'hui" };
  }
  if (aujourdHui?.plages.length) {
    for (const [debut, fin] of aujourdHui.plages) {
      const d = enMinutes(debut);
      let f = enMinutes(fin);
      if (f <= d) f = 24 * 60; // 00.00-00.00 ou fermeture après minuit
      if (minutes >= d && minutes < f) {
        return { ouvert: true, texte: f >= 24 * 60 - 1 ? 'Ouvert 24h/24' : `Ouvert jusqu'à ${fin.replace('.', 'h')}` };
      }
    }
    if (station.h24) return { ouvert: true, texte: 'Automate 24h/24' };
    const prochaine = aujourdHui.plages.find(([debut]) => enMinutes(debut) > minutes);
    return {
      ouvert: false,
      texte: prochaine ? `Ouvre à ${prochaine[0].replace('.', 'h')}` : 'Fermé',
    };
  }
  if (station.h24) return { ouvert: true, texte: 'Automate 24h/24' };
  return { ouvert: null, texte: 'Horaires non communiqués' };
}

