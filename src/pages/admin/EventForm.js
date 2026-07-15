/**
 * EventForm.js — Formulaire événement redesigné (logique métier inchangée)
 */
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { getAllEvents, getNextEventId } from "../../services/eventService";
import useChangesCart from "../../hooks/useChangesCart";
import Loader from "../../components/Loader";
import getImagePath from "../../components/getImagePath";
import { FiPlus, FiX, FiArrowLeft, FiSave, FiImage, FiCheckCircle } from "react-icons/fi";
import { API_BASE_URL } from "../../services/apiConfig";

const inputCls = "block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors";
const labelCls = "block text-base font-medium text-[#1A1D27] mb-2";
const sectionCls = "bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-7";
const sectionTitleCls = "text-lg font-semibold text-[#1A1D27] pb-4 mb-7 border-b border-[#F1F4F9]";

const emptyForm = {
  id:"", titre:"", type:"", date:"", lieu:"", image:"", description:"",
  fullDescription:"", cta:"Voir événement", placesLeft:"", details:"",
  schedule:"", price:"", registrationLink:"", contributors:[], gallery:[],
  quote:"", quoteAuthor:"",
};

const EventForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = useMemo(() => !!id, [id]);
  const { addChange, openModal } = useChangesCart();

  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [imagePreview, setImagePreview] = useState("");
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [imageError, setImageError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  // vrais File objects pour upload Cloudinary
  const [imageFile, setImageFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]); // [{index, file}]
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const ALLOWED_FILE_TYPES = ["image/jpeg","image/png","image/webp","image/gif"];

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true); setError(null);
      try {
        if (isEditing) {
          const events = await getAllEvents();
          const eid = typeof id==="string" ? parseInt(id,10) : id;
          const ev = events.find(e=>e.id===eid);
          if (!ev) throw new Error("Événement non trouvé");
          if (mounted) setFormData({...emptyForm,...ev});
        } else {
          const nextId = await getNextEventId();
          if (mounted) setFormData(p=>({...p,id:nextId}));
        }
      } catch(e) { if (mounted) setError(e.message||"Erreur lors du chargement"); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [id, isEditing]);

  useEffect(() => {
    if (formData.image) setImagePreview(getImagePath(formData.image, "events"));
    else setImagePreview("");
    if (formData.gallery?.length > 0) {
      setGalleryPreviews(formData.gallery.map(item => ({
        ...item,
        // item.image peut être une URL string (Cloudinary) ou un objet {url}
        preview: item.image ? getImagePath(item.image, "events") : "",
      })));
    } else {
      setGalleryPreviews([]);
    }
  }, [formData.image, formData.gallery]);

  /* ── Upload vers Cloudinary ── */
  const uploadToCloudinary = async (file, folder = 'events') => {
    const token = localStorage.getItem('adminToken') || '';
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE_URL}/upload/${folder}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    if (!res.ok) { const d = await res.json().catch(()=>({})); throw new Error(d.error || 'Erreur upload'); }
    return res.json(); // { url, public_id }
  };

  const validateImageFile = (file) => {
    if (!file) return "Aucun fichier sélectionné";
    if (!ALLOWED_FILE_TYPES.includes(file.type)) return "Format non supporté";
    if (file.size > MAX_FILE_SIZE) return "Le fichier est trop volumineux (10 Mo max)";
    return "";
  };

  const handleImageUpload = (file, callback) => {
    const err = validateImageFile(file);
    if (err) { setImageError(err); return null; }
    setImageError("");
    const r = new FileReader(); r.onloadend=()=>callback(r.result); r.readAsDataURL(file);
    return file;  // retourne le File (plus seulement le nom)
  };
  const handleDragOver=(e)=>{e.preventDefault();setIsDragging(true);};
  const handleDragLeave=()=>setIsDragging(false);
  const handleDrop=(e,callback)=>{
    e.preventDefault(); setIsDragging(false);
    const file=e.dataTransfer.files[0];
    if (file) {
      const f = handleImageUpload(file, preview=>callback(preview, file));
      if (f) { setImageFile(f); setFormData(p=>({...p,image:f.name})); }
    }
  };
  const handleChange=(e)=>{
    const {name,value,type,files}=e.target;
    if (type==="file"&&files[0]&&name==="image") {
      const f = files[0];
      const result = handleImageUpload(f, preview=>setImagePreview(preview));
      if (result) { setImageFile(f); setFormData(p=>({...p,[name]:f.name})); }
    } else { setFormData(p=>({...p,[name]:value})); }
  };

  const addContributor=()=>setFormData(p=>({...p,contributors:[...(p.contributors||[]),{name:"",role:"",avatar:""}]}));
  const updateContributor=(index,field,value)=>setFormData(p=>{const a=[...(p.contributors||[])];a[index]={...a[index],[field]:value};return{...p,contributors:a};});
  const removeContributor=(index)=>setFormData(p=>{const a=[...(p.contributors||[])];a.splice(index,1);return{...p,contributors:a};});
  const addGalleryItem=()=>{setFormData(p=>({...p,gallery:[...(p.gallery||[]),{image:"",caption:""}]}));setGalleryPreviews(p=>[...p,{preview:"",error:""}]);};
  const updateGalleryItem=(index,field,value,file)=>{
    if (file) {
      const err=validateImageFile(file);
      if (err){setGalleryPreviews(p=>{const n=[...p];n[index]={...n[index],error:err};return n;});return;}
      // Stocker le vrai File pour l'upload
      setGalleryFiles(prev=>{
        const updated=[...prev];
        updated[index]={index,file};
        return updated.filter(Boolean);
      });
      const r=new FileReader();
      r.onloadend=()=>{
        setGalleryPreviews(p=>{const n=[...p];n[index]={...n[index],preview:r.result,error:""};return n;});
        setFormData(p=>{const a=[...(p.gallery||[])];a[index]={...a[index],[field]:file.name};return{...p,gallery:a};});
      };
      r.readAsDataURL(file);
    } else { setFormData(p=>{const a=[...(p.gallery||[])];a[index]={...a[index],[field]:value};return{...p,gallery:a};}); }
  };
  const removeGalleryItem=(index)=>{
    setFormData(p=>{const a=[...(p.gallery||[])];a.splice(index,1);return{...p,gallery:a};});
    setGalleryPreviews(p=>{const n=[...p];n.splice(index,1);return n;});
    setGalleryFiles(prev=>prev.filter(gf=>gf.index!==index));
  };
  const handleGalleryDrop=(e,index)=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)updateGalleryItem(index,"image",null,file);};

  const handleSubmit=async(e)=>{
    e.preventDefault();
    try {
      const errs=[];
      if (formData.date&&Number.isNaN(Date.parse(formData.date))) errs.push("Date invalide");
      if (formData.registrationLink&&!/^https?:\/\//i.test(String(formData.registrationLink).trim())) errs.push("Lien d'inscription invalide (doit commencer par http(s)://)");
      if (formData.placesLeft !== "" && (Number.isNaN(Number(formData.placesLeft)) || Number(formData.placesLeft) < 0)) errs.push("Places restantes doit être un nombre positif");
      if (errs.length>0){setValidationErrors(errs);return;}
      setValidationErrors([]);
      setUploading(true);

      const now=new Date().toISOString();
      let imageUrl = formData.image;
      let imagePublicId = formData.image_public_id || null;

      // ── Upload image principale si nouveau fichier ──
      if (imageFile) {
        const uploaded = await uploadToCloudinary(imageFile, 'events');
        imageUrl      = uploaded.url;
        imagePublicId = uploaded.public_id;
      }

      // ── Upload images galerie nouvelles ──
      let gallery = [...(formData.gallery||[])];
      for (const gf of galleryFiles) {
        if (!gf?.file) continue;
        const uploaded = await uploadToCloudinary(gf.file, 'events');
        if (gallery[gf.index]) {
          gallery[gf.index] = { ...gallery[gf.index], image: uploaded.url, public_id: uploaded.public_id };
        }
      }

      const payload={
        ...formData,
        image: imageUrl,
        image_public_id: imagePublicId,
        gallery,
        id:isEditing?(typeof id==="string"?parseInt(id,10):id):formData.id,
        dateAdded:formData.dateAdded||now,
        dateUpdated:now,
        placesLeft:formData.placesLeft===""?"":Number(formData.placesLeft),
      };

      if (isEditing) addChange({type:"update",targetId:payload.id,payload,resource:"event",source:"EventForm"});
      else addChange({type:"create",payload,resource:"event",source:"EventForm"});

      // Réinitialiser les files après ajout au panier
      setImageFile(null);
      setGalleryFiles([]);

      setSuccessMsg(isEditing ? 'Événement ajouté au panier de modifications ✓' : 'Événement ajouté au panier de création ✓');
      setTimeout(() => { setSuccessMsg(''); navigate("/admin/events"); }, 2000);
      openModal();

    } catch(err) {
      console.error(err);
      setError("Erreur lors de la soumission : " + err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading && !uploading) return <div className="flex justify-center items-center min-h-[400px]"><Loader /></div>;
  if (error) return <div className="p-4 text-red-600 bg-red-50 rounded-[10px] border border-red-100 text-sm">{error}</div>;

  return (
    <div className="space-y-6 min-h-0 overflow-y-auto pb-8 pr-1">
      {/* ── Message succès ── */}
      {successMsg && (
        <div className="flex items-center gap-3 px-5 py-4 rounded-xl border bg-emerald-50 border-emerald-100 text-emerald-700 text-base font-medium animate-fade-in">
          <FiCheckCircle size={18} className="flex-shrink-0"/>
          {successMsg}
        </div>
      )}
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#1A1D27]">
            {isEditing ? "Modifier l'événement" : "Nouvel événement"}
          </h2>
          <p className="text-base text-[#6B7594] mt-0.5">
            {isEditing ? "Modifiez les détails de cet événement." : "Remplissez les informations de l'événement."}
          </p>
        </div>
        <Link to="/admin/events"
          className="flex items-center gap-2 px-4 py-2.5 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors">
          <FiArrowLeft size={16}/>Retour
        </Link>
      </div>

      {/* Erreurs de validation */}
      {validationErrors.length>0&&(
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-[10px]">
          <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
          </svg>
          <ul className="text-sm text-red-700 space-y-0.5 list-disc list-inside">
            {validationErrors.map((m,i)=><li key={i}>{m}</li>)}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit} onKeyDown={(e)=>{if(e.key==="Enter"&&e.target.tagName!=="TEXTAREA")e.preventDefault();}} className="space-y-5">

        {/* ── Section 1 : Informations de base ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Informations de base</h3>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-5">
            <div className="sm:col-span-1">
              <label className={labelCls}>ID</label>
              <input value={formData.id} disabled className="block w-full px-3 py-2.5 text-sm text-[#A0A9C4] bg-[#F1F4F9] border border-[#E5E9F2] rounded-lg cursor-not-allowed"/>
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>Titre <span className="text-red-500">*</span></label>
              <input name="titre" value={formData.titre} onChange={handleChange} required className={inputCls} placeholder="Titre de l'événement"/>
            </div>
            <div className="sm:col-span-1">
              <label className={labelCls}>Type</label>
              <input name="type" value={formData.type} onChange={handleChange} className={inputCls} placeholder="Concert…"/>
            </div>
            <div className="sm:col-span-1">
              <label className={labelCls}>Date</label>
              <input type="date" name="date" value={formData.date} onChange={handleChange} className={inputCls}/>
            </div>
            <div className="sm:col-span-6">
              <label className={labelCls}>Lieu</label>
              <input name="lieu" value={formData.lieu} onChange={handleChange} className={inputCls} placeholder="Adresse ou lieu"/>
            </div>
          </div>
        </div>

        {/* ── Section 2 : Détails & Programme ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Détails & Programme</h3>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-5">
            <div className="sm:col-span-6">
              <label className={labelCls}>Description courte</label>
              <textarea name="description" value={formData.description} onChange={handleChange} rows={3} className={inputCls} placeholder="Résumé de l'événement…"/>
            </div>
            <div className="sm:col-span-6">
              <label className={labelCls}>Description complète</label>
              <textarea name="fullDescription" value={formData.fullDescription} onChange={handleChange} rows={5} className={inputCls}/>
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>Détails</label>
              <textarea name="details" value={formData.details} onChange={handleChange} rows={3} className={inputCls}/>
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>Programme / Horaires</label>
              <textarea name="schedule" value={formData.schedule} onChange={handleChange} rows={3} className={inputCls} placeholder={"19h00 : Ouverture\n20h30 : Début\n23h00 : Fin"}/>
            </div>
          </div>
        </div>

        {/* ── Section 3 : Tarification ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Tarification & Capacité</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
            <div>
              <label className={labelCls}>CTA</label>
              <input name="cta" value={formData.cta} onChange={handleChange} className={inputCls}/>
            </div>
            <div>
              <label className={labelCls}>Prix</label>
              <input name="price" value={formData.price} onChange={handleChange} className={inputCls} placeholder="Ex: 45 €"/>
            </div>
            <div>
              <label className={labelCls}>Places restantes</label>
              <input type="number" name="placesLeft" value={formData.placesLeft} onChange={handleChange} className={inputCls}/>
            </div>
            <div>
              <label className={labelCls}>Lien d'inscription</label>
              <input name="registrationLink" value={formData.registrationLink} onChange={handleChange} className={inputCls} placeholder="https://…"/>
            </div>
          </div>
        </div>

        {/* ── Section 4 : Média ── */}
        <div className={sectionCls}>
          <h3 className={sectionTitleCls}>Média & Galerie</h3>

          {/* Image principale */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className={labelCls + " mb-0"}>Image principale <span className="text-red-500">*</span></label>
              {imagePreview&&(
                <button type="button" onClick={()=>{setImagePreview("");setFormData(p=>({...p,image:""}));setImageError("");}}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors">Supprimer</button>
              )}
            </div>
            {imagePreview?(
              <div className="relative group w-full max-w-sm rounded-xl overflow-hidden border border-[#E5E9F2] bg-[#F8F9FC]">
                <div className="aspect-video"><img src={imagePreview} alt="Aperçu" className="w-full h-full object-cover" onError={()=>setImageError("Impossible de charger l'image")}/></div>
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <label className="cursor-pointer px-4 py-2 bg-white text-[#1A1D27] rounded-lg text-sm font-medium">
                    Changer<input type="file" className="sr-only" accept="image/*" name="image" onChange={handleChange}/>
                  </label>
                </div>
                <button type="button" onClick={()=>{setImagePreview("");setFormData(p=>({...p,image:""}));}}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600">
                  <FiX size={12}/>
                </button>
              </div>
            ):(
              <label
                className={`flex flex-col items-center justify-center w-full max-w-sm h-40 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${isDragging?"border-indigo-400 bg-indigo-50":"border-[#E5E9F2] bg-[#F8F9FC] hover:border-indigo-300 hover:bg-indigo-50/30"}`}
                onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={(e)=>handleDrop(e,preview=>setImagePreview(preview))}>
                <FiImage size={24} className="text-[#A0A9C4] mb-2"/>
                <span className="text-sm font-medium text-indigo-600">Choisir une image</span>
                <span className="text-xs text-[#A0A9C4] mt-0.5">ou glisser-déposer (JPG, PNG, max 10 Mo)</span>
                <input id="event-image" name="image" type="file" className="sr-only" accept="image/*" onChange={handleChange} required={!isEditing}/>
              </label>
            )}
            {imageError&&<p className="mt-2 text-xs text-red-500">{imageError}</p>}
          </div>

          {/* Contributeurs */}
          <div className="mb-7">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-semibold text-[#1A1D27]">Contributeurs</h4>
            </div>
            <div className="space-y-3 bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-4">
              {(formData.contributors||[]).map((c,idx)=>(
                <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end bg-white rounded-lg border border-[#E5E9F2] p-3">
                  <div>
                    <label className="block text-xs text-[#6B7594] mb-1">Nom</label>
                    <input value={c.name||""} onChange={e=>updateContributor(idx,"name",e.target.value)} className={inputCls}/>
                  </div>
                  <div>
                    <label className="block text-xs text-[#6B7594] mb-1">Rôle</label>
                    <input value={c.role||""} onChange={e=>updateContributor(idx,"role",e.target.value)} className={inputCls}/>
                  </div>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-xs text-[#6B7594] mb-1">Avatar (nom fichier)</label>
                      <input value={c.avatar||""} onChange={e=>updateContributor(idx,"avatar",e.target.value)} className={inputCls}/>
                    </div>
                    <button type="button" onClick={()=>removeContributor(idx)}
                      className="px-3 py-2.5 text-xs font-medium text-red-500 bg-red-50 border border-red-100 rounded-lg hover:bg-red-100 transition-colors flex-shrink-0">
                      <FiX size={14}/>
                    </button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addContributor}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors">
                <FiPlus size={15}/>Ajouter un contributeur
              </button>
            </div>
          </div>

          {/* Galerie */}
          <div className="mb-7">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-semibold text-[#1A1D27]">Galerie d'images <span className="text-[#A0A9C4] font-normal text-sm">(optionnel)</span></h4>
              {(formData.gallery||[]).length>0&&(
                <button type="button" onClick={()=>{setFormData(p=>({...p,gallery:[]}));setGalleryPreviews([]);}}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors">Tout supprimer</button>
              )}
            </div>
            <div className="space-y-3 bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-4">
              {(formData.gallery||[]).map((g,idx)=>(
                <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-lg border border-[#E5E9F2] p-4">
                  <div>
                    <label className="block text-xs text-[#6B7594] mb-1.5">Image {idx+1}</label>
                    {galleryPreviews[idx]?.preview?(
                      <div className="relative group aspect-video rounded-lg overflow-hidden bg-[#F8F9FC]">
                        <img src={galleryPreviews[idx].preview} alt={`img ${idx+1}`} className="w-full h-full object-cover"/>
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <label className="cursor-pointer px-3 py-1.5 bg-white text-[#1A1D27] rounded-lg text-xs font-medium">
                            Changer<input type="file" className="sr-only" accept="image/*" onChange={e=>{if(e.target.files?.[0])updateGalleryItem(idx,"image",null,e.target.files[0]);}}/>
                          </label>
                        </div>
                      </div>
                    ):(
                      <label
                        className={`flex flex-col items-center justify-center aspect-video border-2 border-dashed rounded-lg cursor-pointer transition-colors ${galleryPreviews[idx]?.error?"border-red-200 bg-red-50":"border-[#E5E9F2] bg-[#F8F9FC] hover:border-indigo-300"}`}
                        onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={e=>handleGalleryDrop(e,idx)}>
                        <FiImage size={18} className="text-[#A0A9C4] mb-1"/>
                        <span className="text-xs text-indigo-600 font-medium">Choisir</span>
                        {galleryPreviews[idx]?.error&&<span className="text-[10px] text-red-500 text-center mt-1 px-2">{galleryPreviews[idx].error}</span>}
                        <input type="file" className="sr-only" accept="image/*" onChange={e=>{if(e.target.files?.[0])updateGalleryItem(idx,"image",null,e.target.files[0]);}}/>
                      </label>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs text-[#6B7594] mb-1.5">Légende</label>
                    <input type="text" value={g.caption||""} onChange={e=>updateGalleryItem(idx,"caption",e.target.value)} className={inputCls} placeholder="Description de l'image"/>
                    <div className="mt-3 flex justify-end">
                      <button type="button" onClick={()=>removeGalleryItem(idx)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-500 bg-red-50 border border-red-100 rounded-lg hover:bg-red-100 transition-colors">
                        <FiX size={12}/>Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addGalleryItem}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-[0_2px_6px_rgba(99,102,241,0.3)]">
                <FiPlus size={15}/>Ajouter une image
              </button>
            </div>
          </div>

          {/* Citation */}
          <div>
            <h4 className="text-base font-semibold text-[#1A1D27] mb-4">Citation</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Texte de la citation</label>
                <textarea name="quote" value={formData.quote} onChange={handleChange} className={inputCls} rows={2}/>
              </div>
              <div>
                <label className={labelCls}>Auteur de la citation</label>
                <textarea name="quoteAuthor" value={formData.quoteAuthor} onChange={handleChange} className={inputCls} rows={2}/>
              </div>
            </div>
          </div>
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={()=>navigate("/admin/events")}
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
                {isEditing ? "Mettre à jour" : "Créer l'événement"}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EventForm;
