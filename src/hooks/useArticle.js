/**
 * useArticle.js — Source : API PostgreSQL via /api/articles/:id
 */
import { useEffect, useState } from 'react';
import { getArticleById } from '../services/articleService';

export default function useArticle(id) {
  const [article,  setArticle]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [reloadFlag, setReloadFlag] = useState(0);

  const reload = () => setReloadFlag(f => f + 1);

  useEffect(() => {
    if (!id) { setArticle(null); setLoading(false); setError(null); return; }

    let mounted = true;
    setLoading(true);

    getArticleById(id)
      .then(data => {
        if (mounted) { setArticle(data || null); setLoading(false); }
      })
      .catch(e => {
        if (mounted) { setError(e.message); setLoading(false); }
      });

    return () => { mounted = false; };
  }, [id, reloadFlag]);

  return { article, loading, error, reload };
}
