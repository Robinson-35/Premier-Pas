import { Navigate, Route, Routes } from 'react-router';
import { useSession } from './outils/session.jsx';
import { MiseEnPage } from './composants/MiseEnPage.jsx';
import { Protege } from './composants/Protege.jsx';
import { Chargement } from './composants/Etats.jsx';
import { Connexion } from './pages/Connexion.jsx';
import { SaisieCode } from './pages/SaisieCode.jsx';
import { Accueil } from './pages/Accueil.jsx';
import { Assistant } from './pages/Assistant.jsx';
import { Documents, LectureDocument } from './pages/Documents.jsx';
import { Interlocuteurs } from './pages/Interlocuteurs.jsx';
import { MesAcces, MesArrivants, SuiviArrivant } from './pages/Acces.jsx';
import { Arrivees, FicheArrivee, NouvelleArrivee } from './pages/AdminArrivees.jsx';
import { DocumentsAdmin, EditionDocument } from './pages/AdminDocuments.jsx';

const ARRIVANT = ['arrivant'];
const MANAGER = ['manager'];
const RH = ['rh'];
const AGENTS = ['arrivant', 'manager'];

const protege = (roles, element) => <Protege roles={roles}>{element}</Protege>;

/** Les 15 écrans du MVP (E01 à E15), chacun réservé à ses rôles. */
export function App() {
  const { utilisateur, chargement } = useSession();
  if (chargement) return <Chargement />;

  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/connexion/code" element={<SaisieCode />} />
      <Route element={utilisateur ? <MiseEnPage /> : <Navigate to="/connexion" replace />}>
        <Route index element={<Accueil />} />
        <Route path="assistant" element={protege(AGENTS, <Assistant />)} />
        <Route path="documents" element={protege(AGENTS, <Documents />)} />
        <Route path="documents/:id" element={protege(AGENTS, <LectureDocument />)} />
        <Route path="interlocuteurs" element={protege(AGENTS, <Interlocuteurs />)} />
        <Route path="acces" element={protege(ARRIVANT, <MesAcces />)} />
        <Route path="equipe" element={protege(MANAGER, <MesArrivants />)} />
        <Route path="equipe/:id" element={protege(MANAGER, <SuiviArrivant />)} />
        <Route path="admin/arrivees" element={protege(RH, <Arrivees />)} />
        <Route path="admin/arrivees/nouvelle" element={protege(RH, <NouvelleArrivee />)} />
        <Route path="admin/arrivees/:id" element={protege(RH, <FicheArrivee />)} />
        <Route path="admin/documents" element={protege(RH, <DocumentsAdmin />)} />
        <Route path="admin/documents/nouveau" element={protege(RH, <EditionDocument />)} />
        <Route path="admin/documents/:id" element={protege(RH, <EditionDocument />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
