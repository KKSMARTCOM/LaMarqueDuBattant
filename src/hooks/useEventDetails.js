/**
 * useEventDetails.js
 *
 * Description:
 *  Hook personnalisé pour charger les détails d'un événement en fonction de l'ID
 *  provenant des paramètres d'URL (react-router-dom). Fournit les états
 *  `event`, `loading`, `error` et un helper pour revenir à la liste.
 */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
// TODO [DB] : Importer le service API à la place de fetchData une fois la base connectée
// import { getEventById } from '../services/eventService';
import fetchData from '../components/fetchData';

/**
 * Hook personnalisé pour gérer la logique de la page de détail d'un événement.
 */
export function useEventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);

        // -----------------------------------------------------------------------
        // SOURCE ACTUELLE : fichier JSON statique (données pré-remplies)
        // À commenter et remplacer par l'appel API ci-dessous quand la BDD est prête
        // -----------------------------------------------------------------------
        const data = await fetchData('/data/events.json');
        const foundEvent = data.find(e => e.id === parseInt(id));
        // -----------------------------------------------------------------------
        // TODO [DB] : Remplacer les deux lignes ci-dessus par ceci :
        //
        // import { getEventById } from '../services/eventService';
        //
        // const foundEvent = await getEventById(id);
        // -----------------------------------------------------------------------

        if (!foundEvent) {
          setError('Événement non trouvé');
          return;
        }
        setEvent(foundEvent);
      } catch (err) {
        console.error('Erreur lors du chargement de l\'événement:', err);
        setError('Une erreur est survenue lors du chargement de l\'événement');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchEvent();
    } else {
      setError('Aucun identifiant d\'événement fourni');
      setLoading(false);
    }
  }, [id]);

  const handleBackToEvents = () => navigate('/events');

  return { event, loading, error, handleBackToEvents };
}

export default useEventDetails;
