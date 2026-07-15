import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ProductDetailsSection from "../components/ProductDetailsSection";
import ProduitSimilaireCtaSection from "../components/ProduitSimilaireCtaSection";
import { getArticleById } from "../services/articleService";

export default function DetailsProduits() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) { setLoading(false); return; }

    setLoading(true);
    getArticleById(id)
      .then(article => {
        if (article) {
          setProduct({
            ...article,
            // Normaliser les images secondaires → tableau d'URLs
            images: [
              article.image,
              ...(article.secondaryImages || []).map(img =>
                img && typeof img === 'object' ? (img.url || '') : (img || '')
              ),
            ].filter(Boolean),
          });
        } else {
          setProduct(null);
        }
      })
      .catch(err => {
        console.error('Erreur chargement produit:', err);
        setProduct(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="DetailsProduit">
        <Header showCategoriesBar={false} opacity={100} />
        <div className="flex items-center justify-center min-h-screen">
          <div className="w-8 h-8 rounded-full border-2 border-black border-t-transparent animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="DetailsProduit">
        <Header showCategoriesBar={false} opacity={100} />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Produit non trouvé</h2>
            <p className="text-gray-600">Le produit que vous recherchez n'existe pas.</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="DetailsProduit">
      <Header showCategoriesBar={false} opacity={100} />
      <ProductDetailsSection product={product} />
      {product && <ProduitSimilaireCtaSection currentProduct={product} />}
      <Footer />
    </div>
  );
}
