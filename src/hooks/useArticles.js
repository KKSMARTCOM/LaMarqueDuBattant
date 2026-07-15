/**
 * useArticles.js — Source : API PostgreSQL via /api/articles
 */
import { useEffect, useState } from 'react';
import { getAllArticles } from '../services/articleService';

export default function useArticles() {
  const [articles, setArticles] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [reloadFlag, setReloadFlag] = useState(0);

  const reload = () => setReloadFlag(f => f + 1);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    getAllArticles()
      .then(data => {
        if (mounted) { setArticles(Array.isArray(data) ? data : []); setLoading(false); }
      })
      .catch(e => {
        if (mounted) { setError(e.message); setLoading(false); }
      });

    return () => { mounted = false; };
  }, [reloadFlag]);

  return { articles, loading, error, reload };
}
