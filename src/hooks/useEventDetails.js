/**
 * useEventDetails.js — Source : API PostgreSQL via /api/events/:id
 */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEventById } from '../services/eventService';

export function useEventDetails() {
  const { id }       = useParams();
  const navigate     = useNavigate();
  const [event,    setEvent]   = useState(null);
  const [loading,  setLoading] = useState(true);
  const [error,    setError]   = useState('');

  useEffect(() => {
    if (!id) { setError("Aucun identifiant d'événement fourni"); setLoading(false); return; }

    let mounted = true;
    setLoading(true);

    getEventById(id)
      .then(found => {
        if (!mounted) return;
        if (!found) { setError('Événement non trouvé'); }
        else        { setEvent(found); }
        setLoading(false);
      })
      .catch(e => {
        if (mounted) { setError(e.message); setLoading(false); }
      });

    return () => { mounted = false; };
  }, [id]);

  const handleBackToEvents = () => navigate('/events');
  return { event, loading, error, handleBackToEvents };
}

export default useEventDetails;
