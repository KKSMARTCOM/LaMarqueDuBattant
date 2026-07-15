/**
 * ArticleForm.js — Formulaire article redesigné (logique métier inchangée)
 */
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiX, FiImage, FiPlus, FiSave, FiCheckCircle } from 'react-icons/fi';
import { getArticleById, getNextArticleId } from '../../services/articleService';
import { getFilterValues } from '../../services/filterService';
import { API_BASE_URL } from '../../services/apiConfig';
import getImagePath from '../../components/getImagePath';
import Loader from '../../components/Loader';
import useChangesCart from '../../hooks/useChangesCart';

/* ── Shared field styles ── */
const inputCls = "block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors";
const labelCls = "block text-base font-medium text-[#1A1D27] mb-2";
const sectionCls = "bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-7";
const sectionTitleCls = "text-lg font-semibold text-[#1A1D27] pb-4 mb-7 border-b border-[#F1F4F9]";

const ArticleForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { addChange } = useChangesCart();

  const COLOR_MAP = {
    'noir':'#000000','blanc':'#FFFFFF','gris':'#808080','gris foncé':'#555555',
    'gris anthracite':'#333333','bleu':'#0000FF','bleu marine':'#001F3F','rouge':'#FF0000',
    'rouge bordeaux':'#800020','rose':'#FFC0CB','rose poudré':'#EEC9D2','jaune':'#FFFF00',
    'marron':'#8B4513','camel':'#C19A6B','taupe':'#483C32','beige':'#F5F5DC','kaki':'#78866B',
    'vert':'#008000','vert militaire':'#4B5320','mauve':'#E0B0FF','blanc cassé':'#F8F8F0','violet':'#8A2BE2','orange':'#FFA500',
  };
  const norm = (s='') => s.toString().trim().toLowerCase();
  const nameToCode = (name) => {
    const key = norm(name);
    if (Array.isArray(filters.couleurs)) {
      const found = filters.couleurs.find(c => typeof c==='string' ? norm(c)===key : norm(c?.name)===key);
      if (found && typeof found==='object' && found.code) return found.code;
    }
    return COLOR_MAP[key] || name;
  };
  const colorEntryToName = (e) => {
    if (!e) return '';
    if (typeof e==='string') return e.includes(':') ? e.split(':')[0].trim() : e;
    return e.name || e.label || '';
  };
  const nameToNameCode = (n) => `${n}:${nameToCode(n)}`;
  const toTitleCase = (s='') => s.toString().trim().toLowerCase().replace(/(^|\s|-|_)[a-zà-ÿ]/g,m=>m.toUpperCase());

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  // imageFile stocke le vrai File objet pour l'upload Cloudinary
  const [imageFile, setImageFile] = useState(null);
  const [secondaryFiles, setSecondaryFiles] = useState([]);
  const [filters, setFilters] = useState({ categories:[], tailles:[], sexe:[], collections:[], couleurs:[] });
  const [formData, setFormData] = useState({
    id:0, title:'', summary:'', price:'', discount_price:'', discount_percent:0,
    category:'', sexe:'Homme', collection:'', stockQuantity:0, image:'',
    secondaryImages:[], sizes:[], availableColors:[], status:'draft',
    dateAdded:new Date().toISOString(), dateUpdated:new Date().toISOString(), collectionId:null
  });
  const [imagePreview, setImagePreview] = useState('');
  const [secondaryImagePreviews, setSecondaryImagePreviews] = useState([]);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const [categories,tailles,sexe,collections,couleurs] = await Promise.all([
          getFilterValues('categories'), getFilterValues('tailles'), getFilterValues('sexe'),
          getFilterValues('collections'), getFilterValues('couleurs'),
        ]);
        setFilters({ categories,tailles,sexe,collections,couleurs });
        if (isEditing) {
          const article = await getArticleById(id);
          if (article) {
            setFormData({
              id:article.id, title:article.title||'', summary:article.summary||'',
              price:article.price||'', discount_price:article.discount_price||'',
              discount_percent:article.discount_percent||0, category:article.category||'',
              sexe:article.sexe||'Homme', collection:article.collection||'',
              stockQuantity:article.stockQuantity||0, image:article.image||'',
              secondaryImages:article.secondaryImages||[], sizes:article.sizes||[],
              availableColors:Array.isArray(article.availableColors)
                ? article.availableColors.map(e=>toTitleCase(colorEntryToName(e))) : [],
              status:article.status||'draft',
              dateAdded:article.dateAdded||new Date().toISOString(),
              dateUpdated:article.dateUpdated||new Date().toISOString(),
              collectionId:article.collectionId||null
            });
            if (article.image) setImagePreview(getImagePath(article.image,'products'));
            if (article.secondaryImages?.length) {
              // secondaryImages peut être [{url, public_id}] (Cloudinary) ou [string] (legacy)
              setSecondaryImagePreviews(
                article.secondaryImages.map(img => {
                  if (!img) return '';
                  if (typeof img === 'object') return img.url || '';
                  return getImagePath(img, 'products');
                })
              );
            }
          }
        } else {
          const nextId = await getNextArticleId();
          setFormData(p=>({...p, id:nextId, dateAdded:new Date().toISOString(), dateUpdated:new Date().toISOString()}));
        }
      } catch(e) { console.error(e); } finally { setLoading(false); }
    };
    init();
  }, [id, isEditing]);

  const handleChange = (e) => {
    const {name,value,type,checked,files} = e.target;
    if (type==='file') {
      if (name==='image' && files[0]) {
        const f = files[0];
        setImageFile(f); // stocker le vrai File pour upload Cloudinary
        setFormData(p=>({...p,image:f.name}));
        const r=new FileReader(); r.onloadend=()=>setImagePreview(r.result); r.readAsDataURL(f);
      } else if (name==='secondaryImages' && files.length>0) {
        const newFiles = Array.from(files);
        setSecondaryFiles(prev=>[...prev,...newFiles]); // stocker les vrais Files
        const names=newFiles.map(f=>f.name);
        setFormData(p=>({...p,secondaryImages:[...p.secondaryImages,...names]}));
        newFiles.forEach(f=>{const r=new FileReader();r.onload=()=>setSecondaryImagePreviews(p=>[...p,r.result]);r.readAsDataURL(f);});
      }
    } else if (name==='collectionId') {
      const idNum=value===''?null:Number(value);
      const col=Array.isArray(filters.collections)?filters.collections.find(c=>c&&Number(c.id)===idNum):null;
      setFormData(p=>({...p,collectionId:idNum,collection:col?.name||''}));
    } else {
      setFormData(p=>({...p,[name]:type==='checkbox'?checked:value}));
    }
  };

  const handleSizeToggle=(size)=>setFormData(p=>({...p,sizes:p.sizes.includes(size)?p.sizes.filter(s=>s!==size):[...p.sizes,size]}));
  const handleColorToggle=(color)=>setFormData(p=>({...p,availableColors:p.availableColors.includes(color)?p.availableColors.filter(c=>c!==color):[...p.availableColors,color]}));
  const removeSecondaryImage=(index)=>{
    const imgs=[...formData.secondaryImages]; const prvs=[...secondaryImagePreviews];
    const fls=[...secondaryFiles];
    imgs.splice(index,1); prvs.splice(index,1); fls.splice(index,1);
    setFormData(p=>({...p,secondaryImages:imgs}));
    setSecondaryImagePreviews(prvs);
    setSecondaryFiles(fls);
  };

  useEffect(()=>{
    if (formData.price && formData.discount_percent) {
      const d=(formData.price*formData.discount_percent)/100;
      setFormData(p=>({...p,discount_price:(formData.price-d).toFixed(2)}));
    } else { setFormData(p=>({...p,discount_price:''})); }
  },[formData.price,formData.discount_percent]);

  /* ── Upload d'un fichier vers Cloudinary via /api/upload/articles ── */
  const uploadToCloudinary = async (file, folder = 'articles') => {
    const token = localStorage.getItem('adminToken') || '';
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE_URL}/upload/${folder}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.error || 'Erreur upload image');
    }
    return res.json(); // { url, public_id }
  };

  const handleSubmit=async(e)=>{
    e.preventDefault(); e.stopPropagation();
    if (!formData.title||!formData.category||!formData.price) return false;
    try {
      setUploading(true);
      setLoading(true);
      const now=new Date().toISOString();

      // ── 1. Upload image principale si c'est un nouveau fichier ──
      let imageUrl = formData.image;
      let imagePublicId = formData.image_public_id || null;

      if (imageFile) {
        const uploaded = await uploadToCloudinary(imageFile, 'articles');
        imageUrl      = uploaded.url;
        imagePublicId = uploaded.public_id;
      }

      // ── 2. Upload images secondaires nouvelles ──
      let secondaryImages = formData.secondaryImages;
      if (secondaryFiles.length > 0) {
        const uploadedSecondaries = await Promise.all(
          secondaryFiles.map(f => uploadToCloudinary(f, 'articles'))
        );
        // Remplacer les noms de fichiers par les URLs Cloudinary
        secondaryImages = [
          // Garder les images existantes déjà uploadées (URLs http)
          ...formData.secondaryImages
            .filter(img => typeof img === 'string' && img.startsWith('http'))
            .map(url => ({ url, public_id: null })),
          // Ajouter les nouvelles
          ...uploadedSecondaries,
        ];
      } else {
        // Normaliser les existantes
        secondaryImages = formData.secondaryImages.map(img =>
          typeof img === 'string'
            ? (img.startsWith('http') ? { url: img, public_id: null } : img)
            : img
        );
      }

      const payload={
        ...formData,
        image: imageUrl,
        image_public_id: imagePublicId,
        secondaryImages,
        availableColors:Array.isArray(formData.availableColors)?formData.availableColors.filter(Boolean).map(nameToNameCode):[],
        id:isEditing?(typeof id==='string'?parseInt(id,10):id):formData.id,
        dateAdded:formData.dateAdded||now, dateUpdated:now,
      };

      if (isEditing) addChange({type:'update',targetId:payload.id,payload,resource:'article',source:'ArticleForm'});
      else addChange({type:'create',payload,resource:'article',source:'ArticleForm'});

      // ── 3. Message de succès ──
      setSuccessMsg(isEditing ? 'Article ajouté au panier de modifications ✓' : 'Article ajouté au panier de création ✓');
      setTimeout(() => setSuccessMsg(''), 5000);

      // Réinitialiser les fichiers après ajout au panier
      setImageFile(null);
      setSecondaryFiles([]);

      return true;
    } catch(err) {
      console.error(err);
      setSuccessMsg(`Erreur : ${err.message}`);
      return false;
    } finally {
      setUploading(false);
      setLoading(false);
    }
  };

  if (loading && !uploading) return <div className="flex justify-center items-center min-h-[400px]"><Loader /></div>;

  return (
    <div className="space-y-6">

      {/* ── Message succès / erreur ── */}
      {successMsg && (
        <div className={`flex items-center gap-3 px-5 py-4 rounded-xl border text-base font-medium animate-fade-in
          ${successMsg.startsWith('Erreur')
            ? 'bg-red-50 border-red-100 text-red-700'
            : 'bg-emerald-50 border-emerald-100 text-emerald-700'
          }`}>
          {successMsg.startsWith('Erreur')
            ? <FiX size={18} className="flex-shrink-0"/>
            : <FiCheckCircle size={18} className="flex-shrink-0"/>
          }
          {successMsg}
        </div>
      )}
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#1A1D27]">
            {isEditing ? 'Modifier l\'article' : 'Nouvel article'}
          </h2>
          <p className="text-base text-[#6B7594] mt-0.5">
            {isEditing ? 'Modifiez les champs puis enregistrez.' : 'Remplissez les informations de l\'article.'}
          </p>
        </div>
        <Link
          to="/admin/articles"
          className="flex items-center gap-2 px-4 py-2.5 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors"
        >
          <FiArrowLeft size={16} />
          Retour
        </Link>
      </div>

      <form
        onSubmit={(e)=>{e.preventDefault();e.stopPropagation();handleSubmit(e);}}
        onKeyDown={(e)=>{if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA')e.preventDefault();}}
        className="space-y-5"
      >
        {/* ── Section 1 : Informations de base ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Informations de base</h3>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-5">
            {/* Titre */}
            <div className="sm:col-span-4">
              <label htmlFor="title" className={labelCls}>Titre <span className="text-red-500">*</span></label>
              <input type="text" name="title" id="title" required value={formData.title} onChange={handleChange}
                placeholder="Ex: T-shirt en coton bio" className={inputCls} />
            </div>
            {/* ID */}
            <div className="sm:col-span-2">
              <label className={labelCls}>ID article</label>
              <input type="text" value={formData.id||''} readOnly disabled
                className="block w-full px-3 py-2.5 text-sm text-[#A0A9C4] bg-[#F1F4F9] border border-[#E5E9F2] rounded-lg cursor-not-allowed" />
            </div>
            {/* Catégorie */}
            <div className="sm:col-span-3">
              <label htmlFor="category" className={labelCls}>Catégorie <span className="text-red-500">*</span></label>
              <select name="category" id="category" required value={formData.category} onChange={handleChange} className={inputCls}>
                <option value="">Sélectionnez une catégorie</option>
                {(filters.categories.length?filters.categories:['Tshirt','Pantalon','Veste','Accessoire']).map(cat=>(
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            {/* Sexe */}
            <div className="sm:col-span-1">
              <label htmlFor="sexe" className={labelCls}>Genre</label>
              <select name="sexe" id="sexe" value={formData.sexe} onChange={handleChange} className={inputCls}>
                {(filters.sexe.length?filters.sexe:['Homme','Femme','Unisexe']).map(s=>(
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {/* Collection */}
            <div className="sm:col-span-2">
              <label htmlFor="collection" className={labelCls}>Collection</label>
              <select name="collectionId" id="collection" value={formData.collectionId??''} onChange={handleChange} className={inputCls}>
                <option value="">Aucune</option>
                {(Array.isArray(filters.collections)?filters.collections:[]).map(c=>(
                  <option key={c.id} value={c.id}>{c.id} — {c.name}</option>
                ))}
              </select>
            </div>
            {/* Description */}
            <div className="sm:col-span-6">
              <label htmlFor="summary" className={labelCls}>Description <span className="text-red-500">*</span></label>
              <textarea name="summary" id="summary" rows={3} required value={formData.summary} onChange={handleChange}
                placeholder="Décrivez brièvement l'article..." className={inputCls} />
            </div>
          </div>
        </div>

        {/* ── Section 2 : Prix & Stock ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Prix & Stock</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
            {/* Prix de base */}
            <div>
              <label htmlFor="price" className={labelCls}>Prix de base <span className="text-red-500">*</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A0A9C4] text-sm">FCFA</span>
                <input type="number" name="price" id="price" required min="0" step="0.01"
                  value={formData.price} onChange={handleChange}
                  className={`${inputCls} pl-12`} placeholder="0" />
              </div>
            </div>
            {/* Réduction */}
            <div>
              <label htmlFor="discount_percent" className={labelCls}>Réduction (%)</label>
              <select name="discount_percent" id="discount_percent" value={formData.discount_percent||0} onChange={handleChange} className={inputCls}>
                {[0,10,20,30,40,50].map(p=>(
                  <option key={p} value={p}>{p}%{p>0&&formData.price?` (-${((formData.price*p)/100).toFixed(0)} FCFA)`:''}</option>
                ))}
              </select>
            </div>
            {/* Prix soldé */}
            <div>
              <label className={labelCls}>Prix soldé <span className="text-xs text-[#A0A9C4] font-normal">(calculé)</span></label>
              <div className="px-3 py-2.5 text-sm font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-lg">
                {formData.discount_price ? `${formData.discount_price} FCFA` : '—'}
              </div>
            </div>
            {/* Stock */}
            <div>
              <label htmlFor="stockQuantity" className={labelCls}>Stock <span className="text-red-500">*</span></label>
              <input type="number" name="stockQuantity" id="stockQuantity" required min="0"
                value={formData.stockQuantity} onChange={handleChange} className={inputCls} />
              <p className="text-xs text-[#A0A9C4] mt-1">0 = Rupture de stock</p>
            </div>
          </div>
        </div>

        {/* ── Section 3 : Tailles & Couleurs ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Tailles & Couleurs</h3>
          {/* Tailles */}
          <div className="mb-6">
            <label className={labelCls}>
              Tailles disponibles <span className="text-red-500">*</span>
              <span className="text-xs text-[#A0A9C4] font-normal ml-2">(au moins une)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {(filters.tailles.length?filters.tailles:['XS','S','M','L','XL','XXL']).map(size=>(
                <button key={size} type="button" onClick={()=>handleSizeToggle(size)}
                  className={`px-5 py-2.5 rounded-lg text-base font-medium border transition-all duration-150
                    ${formData.sizes.includes(size)
                      ?'bg-indigo-600 text-white border-indigo-600 shadow-[0_2px_6px_rgba(99,102,241,0.35)]'
                      :'bg-white text-[#6B7594] border-[#E5E9F2] hover:border-indigo-300 hover:text-indigo-600'
                    }`}>
                  {size}
                </button>
              ))}
            </div>
            {formData.sizes.length===0&&(
              <p className="mt-2 text-xs text-red-500">Veuillez sélectionner au moins une taille</p>
            )}
          </div>
          {/* Couleurs */}
          <div>
            <label className={labelCls}>
              Couleurs disponibles
              <span className="text-xs text-[#A0A9C4] font-normal ml-2">(optionnel)</span>
            </label>
            <div className="flex flex-wrap gap-4">
              {(Array.isArray(filters.couleurs)&&filters.couleurs.length
                ?filters.couleurs.map(c=>typeof c==='string'?{name:c,code:nameToCode(c)}:c)
                :['noir','blanc','bleu','rouge','vert','jaune','rose','gris'].map(n=>({name:n,code:nameToCode(n)}))
              ).map(({name,code})=>{
                const label=toTitleCase(name);
                const isSelected=formData.availableColors.includes(label);
                const needsDark=['#FFFFFF','white','blanc'].includes(String(code));
                return (
                  <div key={label} className="flex flex-col items-center gap-1.5">
                    <button type="button" onClick={()=>handleColorToggle(label)}
                      className={`w-12 h-12 rounded-full border-2 transition-all duration-150 flex items-center justify-center
                        ${isSelected?'border-indigo-500 ring-2 ring-offset-2 ring-indigo-400 scale-110':'border-[#E5E9F2] hover:border-indigo-300 hover:scale-105'}`}
                      style={{backgroundColor:code}} title={label}>
                      {isSelected&&<FiCheck className={`text-lg ${needsDark?'text-black':'text-white'} drop-shadow`}/>}
                    </button>
                    <span className={`text-sm font-medium ${isSelected?'text-indigo-600':'text-[#6B7594]'}`}>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Section 4 : Images ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Images</h3>
          {/* Image principale */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className={labelCls + ' mb-0'}>Image principale <span className="text-red-500">*</span></label>
              {imagePreview&&(
                <button type="button" onClick={()=>{setImagePreview('');setFormData(p=>({...p,image:''}));}}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors">
                  Supprimer
                </button>
              )}
            </div>
            {imagePreview?(
              <div className="relative group w-full max-w-xs rounded-xl overflow-hidden border border-[#E5E9F2] bg-[#F8F9FC]">
                <div className="aspect-[4/5]">
                  <img src={imagePreview} alt="Aperçu" className="w-full h-full object-contain p-2"/>
                </div>
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <label className="cursor-pointer px-4 py-2 bg-white text-[#1A1D27] rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                    Changer
                    <input type="file" className="sr-only" accept="image/*" onChange={(e)=>{
                      if(e.target.files[0]){
                        const f=e.target.files[0];
                        setImageFile(f);
                        const r=new FileReader();
                        r.onloadend=()=>setImagePreview(r.result);
                        r.readAsDataURL(f);
                        setFormData(p=>({...p,image:f.name}));
                      }
                    }} />
                  </label>
                </div>
                <button type="button" onClick={()=>{setImagePreview('');setFormData(p=>({...p,image:''}));}}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors">
                  <FiX size={12}/>
                </button>
              </div>
            ):(
              <label className="flex flex-col items-center justify-center w-full max-w-xs h-40 border-2 border-dashed border-[#E5E9F2] rounded-xl bg-[#F8F9FC] hover:border-indigo-300 hover:bg-indigo-50/30 cursor-pointer transition-colors">
                <FiImage size={24} className="text-[#A0A9C4] mb-2"/>
                <span className="text-sm font-medium text-indigo-600">Choisir une image</span>
                <span className="text-xs text-[#A0A9C4] mt-0.5">JPG, PNG (max 10 Mo)</span>
                <input name="image" type="file" className="sr-only" accept="image/*" onChange={handleChange} required={!isEditing}/>
              </label>
            )}
          </div>

          {/* Galerie secondaire */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className={labelCls + ' mb-0'}>
                Galerie <span className="text-xs text-[#A0A9C4] font-normal">(max 5 images)</span>
              </label>
              {secondaryImagePreviews.length>0&&(
                <button type="button" onClick={()=>{setSecondaryImagePreviews([]);setFormData(p=>({...p,secondaryImages:[]}));}}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors">
                  Tout supprimer
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              {secondaryImagePreviews.map((preview,index)=>(
                <div key={index} className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#E5E9F2] bg-[#F8F9FC]">
                  <img src={preview} alt={`img ${index+1}`} className="w-full h-full object-contain p-1"/>
                  <button type="button" onClick={()=>removeSecondaryImage(index)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors">
                    <FiX size={10}/>
                  </button>
                </div>
              ))}
              {secondaryImagePreviews.length<5&&(
                <label className="w-20 h-20 flex flex-col items-center justify-center border-2 border-dashed border-[#E5E9F2] rounded-xl bg-[#F8F9FC] hover:border-indigo-300 hover:bg-indigo-50/30 cursor-pointer transition-colors">
                  <FiPlus size={18} className="text-[#A0A9C4]"/>
                  <span className="text-[10px] text-[#A0A9C4] mt-0.5">{5-secondaryImagePreviews.length} restantes</span>
                  <input id="secondary-images" name="secondaryImages" type="file" className="sr-only" accept="image/*" multiple onChange={handleChange}/>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-[#A0A9C4]">
            {isEditing
              ? `Mis à jour le ${new Date(formData.dateUpdated||Date.now()).toLocaleDateString('fr-FR')}`
              : `Créé le ${new Date().toLocaleDateString('fr-FR')}`
            }
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={()=>navigate('/admin/articles')}
              disabled={uploading}
              className="px-5 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] disabled:opacity-50 transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={uploading}
              className="flex items-center gap-2 px-6 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(99,102,241,0.35)] transition-all">
              {uploading ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                  </svg>
                  Upload en cours…
                </>
              ) : (
                <>
                  <FiSave size={16}/>
                  {isEditing ? 'Mettre à jour' : 'Créer l\'article'}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ArticleForm;
