'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import { UploadCloudIcon, FileTextIcon, Trash2Icon } from 'lucide-react'

export default function AttachmentsTab() {
    const { formData, setFormData } = useConsultation()

    return (
        <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Clinical Attachments</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Upload X-rays, images, or other clinical documents</p>
            </div>
            <div
                className="border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center hover:border-gray-400 hover:bg-gray-50 transition-all cursor-pointer group"
                onClick={() => document.getElementById('file-upload-input')?.click()}
                onDragOver={e => { e.preventDefault(); }}
                onDrop={e => {
                    e.preventDefault();
                    const dropped = Array.from(e.dataTransfer.files);
                    setFormData({ ...formData, files: [...formData.files, ...dropped] });
                }}
            >
                <UploadCloudIcon size={40} className="mx-auto text-gray-300 group-hover:text-gray-900 transition-colors mb-4" />
                <p className="text-sm font-black text-gray-400 group-hover:text-gray-900 transition-colors">Drop files here or click to browse</p>
                <p className="text-[10px] font-bold text-gray-300 mt-1">Supports: PNG, JPG, PDF, DICOM</p>
                <input
                    id="file-upload-input"
                    type="file"
                    multiple
                    accept="image/*,.pdf,.dcm"
                    className="hidden"
                    onChange={e => {
                        const selected = Array.from(e.target.files || []);
                        setFormData({ ...formData, files: [...formData.files, ...selected] });
                        e.target.value = "";
                    }}
                />
            </div>
            {formData.files.length > 0 && (
                <div className="space-y-3">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{formData.files.length} File(s) Queued</p>
                    <div className="space-y-2">
                        {formData.files.map((file, idx) => (
                            <div key={idx} className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-100 rounded-2xl group/file animate-in slide-in-from-left-2 duration-200">
                                <div className="h-9 w-9 bg-white rounded-xl flex items-center justify-center border border-gray-100 shadow-sm text-gray-400 shrink-0">
                                    <FileTextIcon size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-black text-gray-700 truncate">{file.name}</p>
                                    <p className="text-[9px] font-bold text-gray-400 mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const newFiles = [...formData.files];
                                        newFiles.splice(idx, 1);
                                        setFormData({ ...formData, files: newFiles });
                                    }}
                                    className="text-gray-300 hover:text-red p-2 opacity-0 group-hover/file:opacity-100 transition-all"
                                >
                                    <Trash2Icon size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
