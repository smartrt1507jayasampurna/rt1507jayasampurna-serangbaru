"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
  Upload,
  Search,
  Calendar,
  Folder,
  FolderOpen,
  Edit2,
  ArrowLeft,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

interface GaleriItem {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  folderId: string | null;
  createdAt: string;
}

interface GaleriFolder {
  id: string;
  name: string;
  createdAt: string;
  photos: GaleriItem[];
}

export default function GaleriView({
  initialFolders,
  initialUncategorized,
  userRole,
}: {
  initialFolders: GaleriFolder[];
  initialUncategorized: GaleriItem[];
  userRole: string;
}) {
  const [folders, setFolders] = useState<GaleriFolder[]>(initialFolders);
  const [uncategorized, setUncategorized] = useState<GaleriItem[]>(initialUncategorized);
  
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  
  // Modals
  const [showAddPhotoModal, setShowAddPhotoModal] = useState(false);
  const [showAddFolderModal, setShowAddFolderModal] = useState(false);
  const [showRenameFolderModal, setShowRenameFolderModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<GaleriItem | null>(null);
  
  // Forms
  const [photoForm, setPhotoForm] = useState({ title: "", description: "" });
  const [folderForm, setFolderForm] = useState({ name: "" });
  const [renameForm, setRenameForm] = useState({ id: "", name: "" });
  
  const [uploadFolderId, setUploadFolderId] = useState<string>("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isAdmin = userRole === "admin";

  useEffect(() => {
    setMounted(true);
  }, []);

  // Set default upload folder when opening add photo modal
  const openAddPhoto = (folderId: string | null = null) => {
    setUploadFolderId(folderId || "");
    setShowAddPhotoModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderForm.name.trim()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/galeri/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: folderForm.name }),
      });

      if (!res.ok) throw new Error("Gagal membuat folder");

      const newFolder = await res.json();
      newFolder.photos = [];
      setFolders([...folders, newFolder]);
      setFolderForm({ name: "" });
      setShowAddFolderModal(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRenameFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameForm.name.trim() || !renameForm.id) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/galeri/folders/${renameForm.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: renameForm.name }),
      });

      if (!res.ok) throw new Error("Gagal mengubah nama folder");

      const updated = await res.json();
      setFolders(folders.map(f => f.id === renameForm.id ? { ...f, name: updated.name } : f));
      setShowRenameFolderModal(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFolder = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Apakah Anda yakin ingin menghapus folder "${name}"? Semua foto di dalamnya akan ikut terhapus.`)) return;

    try {
      const res = await fetch(`/api/galeri/folders/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Gagal menghapus folder");

      setFolders(folders.filter(f => f.id !== id));
      if (selectedFolderId === id) {
        setSelectedFolderId(null);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fotoFile || !photoForm.title) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("title", photoForm.title);
      fd.append("description", photoForm.description);
      fd.append("foto", fotoFile);
      if (uploadFolderId) {
        fd.append("folderId", uploadFolderId);
      }

      const res = await fetch("/api/galeri", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) throw new Error("Gagal mengunggah foto");

      const newPhoto = await res.json();
      
      if (newPhoto.folderId) {
        setFolders(folders.map(f => f.id === newPhoto.folderId ? { ...f, photos: [newPhoto, ...f.photos] } : f));
      } else {
        setUncategorized([newPhoto, ...uncategorized]);
      }
      
      // Reset form
      setPhotoForm({ title: "", description: "" });
      setFotoFile(null);
      setPreviewUrl(null);
      setShowAddPhotoModal(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePhoto = async (id: string, folderId: string | null, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent opening lightbox
    if (!confirm("Apakah Anda yakin ingin menghapus foto ini?")) return;

    try {
      const res = await fetch(`/api/galeri/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Gagal menghapus foto");

      if (folderId) {
        setFolders(folders.map(f => f.id === folderId ? { ...f, photos: f.photos.filter(p => p.id !== id) } : f));
      } else {
        setUncategorized(uncategorized.filter(p => p.id !== id));
      }
      
      if (selectedItem?.id === id) {
        setSelectedItem(null);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Navigation/Breadcrumb logic
  const currentFolder = selectedFolderId === "uncategorized"
    ? { id: "uncategorized", name: "Foto Lainnya", photos: uncategorized }
    : folders.find(f => f.id === selectedFolderId);

  // Search logic inside folders or root
  const matchesSearch = (item: GaleriItem) => {
    return (
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
    );
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/20"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-blue-400" /> Galeri Foto RT
          </h2>
          <p className="text-white/60 text-sm mt-1">
            {selectedFolderId 
              ? `${currentFolder?.photos.length || 0} foto di dalam folder "${currentFolder?.name}"`
              : `${folders.reduce((acc, f) => acc + f.photos.length, 0) + uncategorized.length} total foto`}
          </p>
        </div>

        {/* Admin Actions */}
        {isAdmin && (
          <div className="flex gap-3">
            {!selectedFolderId && (
              <button
                onClick={() => setShowAddFolderModal(true)}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold text-slate-700 border border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50 shadow-sm transition-all active:scale-95"
              >
                <Plus className="w-4 h-4 text-blue-600" /> Buat Folder
              </button>
            )}
            <button
              onClick={() => openAddPhoto(selectedFolderId === "uncategorized" ? null : selectedFolderId)}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all"
              style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
            >
              <Plus className="w-4 h-4" /> Unggah Foto
            </button>
          </div>
        )}
      </div>

      {/* BREADCRUMB OR SEARCH */}
      {selectedFolderId ? (
        <button
          onClick={() => { setSelectedFolderId(null); setSearch(""); }}
          className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Folder
        </button>
      ) : null}

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-white/40" />
        </div>
        <input
          type="text"
          className="glass-input w-full pl-12 pr-4 py-4 rounded-2xl text-base"
          placeholder={selectedFolderId ? `Cari foto di dalam "${currentFolder?.name}"...` : "Cari folder berdasarkan nama..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* ================= VIEW 1: ROOT FOLDER LIST ================= */}
      {!selectedFolderId && (
        <div className="space-y-6">
          {/* Folders Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {/* Normal Folders filtered by search */}
            {folders
              .filter(f => f.name.toLowerCase().includes(search.toLowerCase()))
              .map((folder) => {
                const latestPhoto = folder.photos[0];
                return (
                  <motion.div
                    key={folder.id}
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    onClick={() => setSelectedFolderId(folder.id)}
                    className="cursor-pointer group relative"
                  >
                    <GlassCard className="p-0 overflow-hidden flex flex-col h-full border border-white/10 hover:border-white/20 transition-all duration-300">
                      {/* Folder Cover Image Stack */}
                      <div className="w-full h-44 relative bg-slate-900 flex items-center justify-center border-b border-white/5">
                        {latestPhoto ? (
                          <img
                            src={latestPhoto.imageUrl}
                            alt={folder.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-white/30">
                            <Folder className="w-12 h-12 stroke-[1.5]" />
                            <span className="text-xs font-medium">Folder Kosong</span>
                          </div>
                        )}

                        {/* Folder Indicator Badge in corner */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md text-xs font-semibold text-white/90">
                          <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
                          <span>Folder</span>
                        </div>
                      </div>

                      {/* Folder Details */}
                      <div className="p-4 flex flex-col justify-between flex-1 min-w-0">
                        <div>
                          <h3 className="font-bold text-lg text-white/95 group-hover:text-blue-400 transition-colors truncate">
                            {folder.name}
                          </h3>
                          <p className="text-xs text-white/40 mt-1">
                            Dibuat: {formatDate(folder.createdAt)}
                          </p>
                        </div>
                        
                        <div className="flex justify-between items-center mt-4 pt-3 border-t border-white/5">
                          <span className="text-xs font-bold text-blue-300 bg-blue-500/10 px-2.5 py-1 rounded-full">
                            {folder.photos.length} Foto
                          </span>

                          {/* Admin controls for folder */}
                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRenameForm({ id: folder.id, name: folder.name });
                                  setShowRenameFolderModal(true);
                                }}
                                className="p-1.5 rounded-lg text-white/50 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
                                title="Ubah nama folder"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteFolder(folder.id, folder.name, e)}
                                className="p-1.5 rounded-lg text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                title="Hapus folder beserta isinya"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}

            {/* General/Uncategorized Photos Folder Card */}
            {(uncategorized.length > 0 || isAdmin) && search === "" && (
              <motion.div
                whileHover={{ y: -6 }}
                onClick={() => setSelectedFolderId("uncategorized")}
                className="cursor-pointer group relative"
              >
                <GlassCard className="p-0 overflow-hidden flex flex-col h-full border border-white/10 hover:border-white/20 transition-all duration-300">
                  <div className="w-full h-44 relative bg-slate-900 flex items-center justify-center border-b border-white/5">
                    {uncategorized[0] ? (
                      <img
                        src={uncategorized[0].imageUrl}
                        alt="Foto Umum"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-white/30">
                        <Folder className="w-12 h-12 stroke-[1.5]" />
                        <span className="text-xs font-medium">Folder Kosong</span>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md text-xs font-semibold text-white/90">
                      <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
                      <span>Folder Umum</span>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col justify-between flex-1 min-w-0">
                    <div>
                      <h3 className="font-bold text-lg text-white/95 group-hover:text-blue-400 transition-colors truncate">
                        Foto Umum / Lainnya
                      </h3>
                      <p className="text-xs text-white/40 mt-1">
                        Foto tanpa kategori/album khusus
                      </p>
                    </div>
                    
                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-white/5">
                      <span className="text-xs font-bold text-blue-300 bg-blue-500/10 px-2.5 py-1 rounded-full">
                        {uncategorized.length} Foto
                      </span>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </div>
        </div>
      )}

      {/* ================= VIEW 2: PHOTOS INSIDE FOLDER ================= */}
      {selectedFolderId && currentFolder && (
        <div className="space-y-6">
          {/* Folder Details Banner */}
          <div className="p-6 rounded-3xl border border-indigo-500/30 bg-slate-900 relative overflow-hidden shadow-lg">
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400 bg-blue-500/15 px-3 py-1 rounded-full">
                  {selectedFolderId === "uncategorized" ? "Default Folder" : "Album Kategori"}
                </span>
                <h1 className="text-3xl font-extrabold text-white mt-2 flex items-center gap-2">
                  {currentFolder.name}
                </h1>
                <p className="text-sm text-white/50 mt-1">
                  Berisi {currentFolder.photos.length} berkas foto kegiatan
                </p>
              </div>
              
              {isAdmin && selectedFolderId !== "uncategorized" && (
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setRenameForm({ id: currentFolder.id, name: currentFolder.name });
                      setShowRenameFolderModal(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white transition-all"
                  >
                    <Edit2 className="w-4 h-4" /> Ubah Nama Folder
                  </button>
                  <button
                    onClick={(e) => handleDeleteFolder(currentFolder.id, currentFolder.name, e)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-red-500/20 hover:border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-300 transition-all"
                  >\n                    <Trash2 className="w-4 h-4" /> Hapus Folder\n                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Photos Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {currentFolder.photos.filter(matchesSearch).length === 0 ? (
              <GlassCard className="col-span-full py-16">
                <p className="text-center text-white/40">
                  Tidak ada foto ditemukan di dalam folder ini.
                </p>
              </GlassCard>
            ) : (
              currentFolder.photos.filter(matchesSearch).map((photo) => (
                <motion.div
                  key={photo.id}
                  layout
                  whileHover={{ y: -6, scale: 1.01 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  onClick={() => setSelectedItem(photo)}
                  className="cursor-pointer group"
                >
                  <GlassCard className="p-0 overflow-hidden flex flex-col h-full border border-white/10 group-hover:border-white/20 transition-colors">
                    {/* Image Thumbnail */}
                    <div className="w-full h-48 relative overflow-hidden bg-slate-900 flex items-center justify-center">
                      <img
                        src={photo.imageUrl}
                        alt={photo.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {isAdmin && (
                        <button
                          onClick={(e) => handleDeletePhoto(photo.id, photo.folderId, e)}
                          className="absolute top-3 right-3 p-2 rounded-xl bg-black/60 hover:bg-red-600/90 text-white/80 hover:text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-200"
                          title="Hapus foto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Photo details */}
                    <div className="p-4 flex flex-col flex-1 min-w-0">
                      <h3 className="font-bold text-lg mb-1 truncate text-white/95 group-hover:text-blue-400 transition-colors">
                        {photo.title}
                      </h3>
                      <p className="text-xs text-white/40 flex items-center gap-1.5 mb-2">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(photo.createdAt)}
                      </p>
                      {photo.description && (
                        <p className="text-sm text-white/60 line-clamp-2 mt-1 break-words">
                          {photo.description}
                        </p>
                      )}
                    </div>
                  </GlassCard>
                </motion.div>
              ))
            )}
          </div>
        </div>
      )}

      {/* LIGHTBOX / FULL PHOTO MODAL */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 md:p-8 backdrop-blur-md"
          >
            {/* Lightbox actions */}
            <div className="absolute top-6 right-6 flex items-center gap-3">
              {isAdmin && (
                <button
                  onClick={(e) => handleDeletePhoto(selectedItem.id, selectedItem.folderId, e)}
                  className="p-3 rounded-full bg-red-600/20 hover:bg-red-600 text-white/80 hover:text-white transition-colors"
                  title="Hapus foto"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={() => setSelectedItem(null)}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card p-0 overflow-hidden max-w-4xl w-full flex flex-col border border-white/20 shadow-[0_0_80px_rgba(0,0,0,0.8)]"
            >
              <div className="max-h-[65vh] overflow-hidden flex items-center justify-center bg-black/50">
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>

              <div className="p-6 md:p-8 bg-slate-950/80 border-t border-white/10">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-4">
                  <h3 className="text-2xl font-extrabold text-white">
                    {selectedItem.title}
                  </h3>
                  <p className="text-sm text-white/50 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-400" />
                    {formatDate(selectedItem.createdAt)}
                  </p>
                </div>
                {selectedItem.description && (
                  <p className="text-base text-white/70 leading-relaxed whitespace-pre-wrap">
                    {selectedItem.description}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: BUAT FOLDER BARU */}
      <AnimatePresence>
        {showAddFolderModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold flex items-center gap-2 text-white">
                  <Folder className="w-5 h-5 text-blue-400" /> Buat Folder Baru
                </h3>
                <button
                  onClick={() => setShowAddFolderModal(false)}
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateFolder} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-white/80">
                    Nama Folder <span className="text-red-400">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    placeholder="Masukkan nama folder (misal: HUT RI Ke-79)"
                    value={folderForm.name}
                    onChange={(e) => setFolderForm({ name: e.target.value })}
                  />
                </div>

                <div className="flex gap-4 mt-8 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddFolderModal(false)}
                    className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !folderForm.name.trim()}
                    className="flex-1 py-4 rounded-2xl text-base font-bold text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all disabled:opacity-60"
                    style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
                  >
                    {loading ? "Membuat..." : "Buat Folder"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: RENAME FOLDER */}
      <AnimatePresence>
        {showRenameFolderModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold flex items-center gap-2 text-white">
                  <Edit2 className="w-5 h-5 text-blue-400" /> Ubah Nama Folder
                </h3>
                <button
                  onClick={() => setShowRenameFolderModal(false)}
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRenameFolder} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-white/80">
                    Nama Folder Baru <span className="text-red-400">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    placeholder="Masukkan nama folder"
                    value={renameForm.name}
                    onChange={(e) => setRenameForm({ ...renameForm, name: e.target.value })}
                  />
                </div>

                <div className="flex gap-4 mt-8 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRenameFolderModal(false)}
                    className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !renameForm.name.trim()}
                    className="flex-1 py-4 rounded-2xl text-base font-bold text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all disabled:opacity-60"
                    style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
                  >
                    {loading ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: UNGGAH FOTO BARU */}
      <AnimatePresence>
        {showAddPhotoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold flex items-center gap-2 text-white">
                  <Plus className="w-5 h-5 text-blue-400" /> Unggah Foto Kegiatan
                </h3>
                <button
                  onClick={() => setShowAddPhotoModal(false)}
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSavePhoto} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-white/80">
                    Judul Foto / Kegiatan <span className="text-red-400">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    placeholder="Masukkan judul atau nama kegiatan"
                    value={photoForm.title}
                    onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-white/80">
                    Folder Tujuan
                  </label>
                  <select
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base bg-slate-900 border border-white/10 text-white/90 focus:border-blue-400"
                    value={uploadFolderId}
                    onChange={(e) => setUploadFolderId(e.target.value)}
                  >
                    <option value="">Foto Umum (Tanpa Folder)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-white/80">
                    Deskripsi / Catatan
                  </label>
                  <textarea
                    rows={3}
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base resize-none"
                    placeholder="Masukkan deskripsi detail mengenai kegiatan ini (opsional)"
                    value={photoForm.description}
                    onChange={(e) => setPhotoForm({ ...photoForm, description: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-white/80">
                    Berkas Foto <span className="text-red-400">*</span>
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex flex-col items-center justify-center gap-2 py-6 rounded-2xl border-2 border-dashed border-white/20 hover:border-blue-400/40 text-base text-white/60 hover:text-blue-300 transition-all bg-white/[0.02] hover:bg-blue-500/[0.02]"
                  >
                    <Upload className="w-6 h-6 text-white/40" />
                    <span className="truncate max-w-xs px-2">
                      {fotoFile ? fotoFile.name : "Pilih gambar dari komputer"}
                    </span>
                  </button>

                  {previewUrl && (
                    <div className="mt-3 relative w-full h-40 rounded-xl overflow-hidden border border-white/10 bg-slate-900">
                      <img
                        src={previewUrl}
                        alt="preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFotoFile(null);
                          setPreviewUrl(null);
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white/80 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-4 mt-8 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPhotoModal(false)}
                    className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !photoForm.title || !fotoFile}
                    className="flex-1 py-4 rounded-2xl text-base font-bold text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all disabled:opacity-60"
                    style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
                  >
                    {loading ? "Menyimpan..." : "Simpan Foto"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
