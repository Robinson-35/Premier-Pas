import { useDonnees } from '../outils/useDonnees.js';
import { lienTelephone } from '../outils/libelles.js';
import { Chargement, MessageErreur } from '../composants/Etats.jsx';

/** E07 Interlocuteurs : le bon contact pour chaque sujet, manager et accueil RH en tête (US-07). */
export function Interlocuteurs() {
  const { donnees, erreur, chargement } = useDonnees('/interlocuteurs');
  if (chargement) return <Chargement />;
  if (erreur) return <MessageErreur erreur={erreur} />;
  return (
    <>
      <h1>À qui m’adresser</h1>
      <ul className="cartes">
        {donnees.interlocuteurs.map((i) => (
          <li key={`${i.id}-${i.sujet}`} className="carte carte-contact">
            <p className="surtitre">{i.sujet}</p>
            <p className="contact-nom">{i.roleInterlocuteur}</p>
            <p className="contact-detail">{i.contact}</p>
            {i.telephone && (
              <a className="bouton bouton-secondaire" href={lienTelephone(i.telephone)}>
                Appeler le {i.telephone}
              </a>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
