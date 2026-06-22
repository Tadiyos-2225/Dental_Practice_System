"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import {
    MessageSquareIcon,
    UsersIcon,
    CalendarIcon,
    ClockIcon,
    SearchIcon,
    RefreshCwIcon,
    UserIcon,
    ChevronRightIcon,
    ActivityIcon,
    SendIcon,
    UserCheckIcon,
    Edit3Icon,
    Trash2Icon
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

interface CaseReview {
    id: string;
    patient: {
        id: string;
        firstName: string;
        lastName: string;
        gender: string;
        cardNumber: string;
        phoneNumber?: string;
    };
    sharedBy: {
        username: string;
    };
    reason: string;
    status: string;
    createdAt: string;
    comments: {
        id: string;
        author: { username: string };
        content: string;
        createdAt: string;
    }[];
}

export default function CaseReviewBoard() {
    const [cases, setCases] = useState<CaseReview[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCase, setSelectedCase] = useState<CaseReview | null>(null);
    const [newComment, setNewComment] = useState("");
    const [isCommenting, setIsCommenting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editReason, setEditReason] = useState("");
    const [editStatus, setEditStatus] = useState("Open");
    const [isProcessing, setIsProcessing] = useState(false);

    const fetchCases = async () => {
        try {
            setLoading(true);
            const res = await api.get("/case-reviews");
            setCases(res.data);
        } catch (error) {
            toast.error("Failed to load review board");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCases();
    }, []);

    const handleAddComment = async () => {
        if (!selectedCase || !newComment.trim()) return;
        try {
            setIsCommenting(true);
            await api.post("/case-reviews/comment", {
                caseId: selectedCase.id,
                content: newComment
            });
            toast.success("Comment added");
            setNewComment("");
            fetchCases(); // Refresh data

            // Update selected case locally to show new comment immediately
            const updatedCasesRes = await api.get("/case-reviews");
            const updatedCases = updatedCasesRes.data;
            setCases(updatedCases);
            const updatedCurrent = updatedCases.find((c: any) => c.id === selectedCase.id);
            if (updatedCurrent) setSelectedCase(updatedCurrent);

        } catch (error) {
            toast.error("Failed to add comment");
        } finally {
            setIsCommenting(false);
        }
    };

    const handleDeleteCase = async () => {
        if (!selectedCase) return;
        try {
            setIsProcessing(true);
            if (confirm("Are you sure you want to delete this case review?")) {
                await api.delete(`/case-reviews/${selectedCase.id}`);
                toast.success("Case deleted successfully");
                setSelectedCase(null);
                fetchCases();
            }
        } catch (error) {
            toast.error("Failed to delete case");
        } finally {
            setIsProcessing(false);
        }
    };

    const startEdit = () => {
        if (!selectedCase) return;
        setEditReason(selectedCase.reason);
        setEditStatus(selectedCase.status);
        setIsEditing(true);
    };

    const handleSaveEdit = async () => {
        if (!selectedCase) return;
        try {
            setIsProcessing(true);
            await api.put("/case-reviews/edit", {
                caseId: selectedCase.id,
                reason: editReason,
                status: editStatus
            });
            toast.success("Case updated successfully");
            setIsEditing(false);
            fetchCases();

            // Update selected case locally
            const updatedCasesRes = await api.get("/case-reviews");
            const updatedCases = updatedCasesRes.data;
            setCases(updatedCases);
            const updatedCurrent = updatedCases.find((c: any) => c.id === selectedCase.id);
            if (updatedCurrent) setSelectedCase(updatedCurrent);

        } catch (error) {
            toast.error("Failed to update case");
        } finally {
            setIsProcessing(false);
        }
    };

    const filteredCases = cases.filter(c =>
        `${c.patient.firstName} ${c.patient.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.patient.cardNumber && String(c.patient.cardNumber).toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.patient.phoneNumber && String(c.patient.phoneNumber).toLowerCase().includes(searchTerm.toLowerCase())) ||
        c.reason.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-8 space-y-8 bg-[#FBFBFB] min-h-screen">
            <Toaster position="bottom-right" />

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-brand-dark flex items-center gap-3">
                        <UsersIcon className="text-brand-blue" size={32} /> Clinical Review Board
                    </h1>
                    <p className="text-gray-400 font-medium mt-1">Multi-doctor collaboration and case consultations</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Filter cases by name, card, phone, or reason..."
                            className="pl-10 pr-4 py-2.5 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all w-72 shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button onClick={fetchCases} className="p-2.5 bg-white border border-gray-100 rounded-xl hover:bg-gray-50 transition-all shadow-sm">
                        <RefreshCwIcon className={`text-gray-400 ${loading ? 'animate-spin' : ''}`} size={20} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredCases.map((c) => (
                    <div key={c.id} className="bg-white rounded-[24px] border border-gray-100 p-6 shadow-sm hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer group" onClick={() => setSelectedCase(c)}>
                        <div className="flex justify-between items-start mb-6">
                            <div className="w-12 h-12 bg-brand-blue/10 rounded-2xl flex items-center justify-center text-brand-blue group-hover:bg-brand-blue group-hover:text-white transition-all">
                                <ActivityIcon size={24} />
                            </div>
                            <span className="px-3 py-1 bg-brand-green/10 text-brand-green text-[10px] font-black uppercase tracking-widest rounded-full">{c.status}</span>
                        </div>

                        <h3 className="text-lg font-black text-brand-dark group-hover:text-brand-blue transition-colors">{c.patient.firstName} {c.patient.lastName}</h3>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight mb-4">Patient ID: {c.patient.cardNumber}</p>

                        <div className="bg-gray-50 rounded-2xl p-4 mb-6">
                            <p className="text-sm font-bold text-gray-600 line-clamp-3 italic">"{c.reason}"</p>
                        </div>

                        <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 bg-gray-200 rounded-full border border-white flex items-center justify-center text-[10px] font-bold text-gray-600">
                                    {c.sharedBy.username[0].toUpperCase()}
                                </div>
                                <span className="text-xs font-bold text-gray-500">Dr. {c.sharedBy.username}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5 text-gray-400">
                                    <MessageSquareIcon size={14} />
                                    <span className="text-xs font-black">{c.comments.length}</span>
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedCase(c);
                                            startEdit();
                                        }}
                                        className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-brand-blue transition-all"
                                    >
                                        <Edit3Icon size={14} />
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedCase(c);
                                            handleDeleteCase();
                                        }}
                                        className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-all"
                                    >
                                        <Trash2Icon size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Case Review Detail Modal */}
            {selectedCase && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[70] flex items-center justify-center p-4">
                    <div className="bg-[#F8F9FD] rounded-[40px] w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-500">
                        {/* Modal Header */}
                        <div className="p-8 bg-white border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 bg-brand-blue text-white rounded-[20px] flex items-center justify-center shadow-lg shadow-brand-blue/20">
                                    <UserIcon size={28} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-brand-dark">{selectedCase.patient.firstName} {selectedCase.patient.lastName}</h2>
                                    <p className="text-sm font-bold text-gray-400">Collaborative Review Case • Ref #{selectedCase.id.slice(0, 8)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={startEdit}
                                    disabled={isProcessing}
                                    className="p-2.5 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-brand-dark rounded-2xl transition-all disabled:opacity-50"
                                >
                                    <Edit3Icon size={20} />
                                </button>
                                <button
                                    onClick={handleDeleteCase}
                                    disabled={isProcessing}
                                    className="p-2.5 flex items-center justify-center bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-2xl transition-all disabled:opacity-50"
                                >
                                    <Trash2Icon size={20} />
                                </button>
                                <button onClick={() => { setSelectedCase(null); setIsEditing(false); }} className="w-12 h-12 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-brand-dark rounded-2xl transition-all">
                                    < ChevronRightIcon size={24} className="rotate-90 md:rotate-0" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
                            {/* Case Context Section */}
                            <div className="w-full lg:w-2/5 p-8 overflow-y-auto border-r border-gray-100 space-y-8">
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-brand-blue uppercase tracking-[0.2em]">Consultation Request</label>
                                    {isEditing ? (
                                        <div className="p-6 bg-white rounded-[32px] border border-gray-100 shadow-sm relative overflow-hidden space-y-4">
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-blue/5 rounded-full -mr-16 -mt-16" />
                                            <textarea
                                                placeholder="Edit consultation reason..."
                                                className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-bold text-brand-dark outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all relative z-10"
                                                value={editReason}
                                                onChange={(e) => setEditReason(e.target.value)}
                                                rows={4}
                                            />
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Status</label>
                                                <select
                                                    value={editStatus}
                                                    onChange={(e) => setEditStatus(e.target.value)}
                                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-700 outline-none"
                                                >
                                                    <option value="Open">Open</option>
                                                    <option value="Resolved">Resolved</option>
                                                    <option value="Archived">Archived</option>
                                                </select>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={handleSaveEdit}
                                                    disabled={isProcessing}
                                                    className="flex-1 p-3 bg-brand-blue text-white rounded-xl text-sm font-black hover:opacity-90 transition-all disabled:opacity-50"
                                                >
                                                    {isProcessing ? <RefreshCwIcon className="animate-spin inline mr-2" size={16} /> : null}
                                                    Save Changes
                                                </button>
                                                <button
                                                    onClick={() => setIsEditing(false)}
                                                    disabled={isProcessing}
                                                    className="p-3 bg-gray-100 text-gray-700 rounded-xl text-sm font-black hover:bg-gray-200 transition-all disabled:opacity-50"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-6 bg-white rounded-[32px] border border-gray-100 shadow-sm relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-blue/5 rounded-full -mr-16 -mt-16" />
                                            <div className="flex items-start justify-between">
                                                <p className="text-sm font-bold text-brand-dark leading-relaxed relative z-10 italic">
                                                    "{selectedCase.reason}"
                                                </p>
                                                <span className="px-3 py-1 bg-brand-green/10 text-brand-green text-[10px] font-black uppercase tracking-widest rounded-full ml-3">
                                                    {selectedCase.status}
                                                </span>
                                            </div>
                                            <div className="mt-4 flex items-center gap-3">
                                                <div className="w-8 h-8 bg-brand-blue/10 rounded-xl flex items-center justify-center text-brand-blue text-xs font-bold">
                                                    {selectedCase.sharedBy.username[0].toUpperCase()}
                                                </div>
                                                <span className="text-xs font-black text-gray-500">Requested by Dr. {selectedCase.sharedBy.username}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-brand-green uppercase tracking-[0.2em]">Patient Basics</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-4 bg-white rounded-2xl border border-gray-50">
                                            <p className="text-[10px] font-black text-gray-300 uppercase">Gender</p>
                                            <p className="text-sm font-bold text-gray-700">{selectedCase.patient.gender}</p>
                                        </div>
                                        <div className="p-4 bg-white rounded-2xl border border-gray-50">
                                            <p className="text-[10px] font-black text-gray-300 uppercase">Card No</p>
                                            <p className="text-sm font-bold text-gray-700">{selectedCase.patient.cardNumber}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 bg-brand-dark rounded-[32px] text-white space-y-4 shadow-xl">
                                    <div className="flex items-center gap-3">
                                        <UserCheckIcon size={20} className="text-brand-green" />
                                        <h4 className="font-black text-sm uppercase tracking-wider">Group Protocol</h4>
                                    </div>
                                    <p className="text-xs text-gray-400 font-bold leading-relaxed">
                                        All shared data is confidential. Please provide evidence-based clinical recommendations for this case.
                                    </p>
                                </div>
                            </div>

                            {/* Discussion Section */}
                            <div className="flex-1 flex flex-col bg-white">
                                <div className="flex-1 p-8 overflow-y-auto space-y-6">
                                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                        <MessageSquareIcon size={14} /> Expert Discussion ({selectedCase.comments.length})
                                    </h4>

                                    <div className="space-y-4">
                                        {selectedCase.comments.map((comment) => (
                                            <div key={comment.id} className="flex gap-4 group">
                                                <div className="w-10 h-10 bg-gray-50 rounded-2xl flex-shrink-0 flex items-center justify-center text-brand-blue font-black text-xs border border-gray-100">
                                                    {comment.author.username[0].toUpperCase()}
                                                </div>
                                                <div className="flex-1 space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-black text-brand-dark underline decoration-brand-blue/30 underline-offset-4">Dr. {comment.author.username}</span>
                                                        <span className="text-[10px] font-bold text-gray-300">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                    <div className="p-4 bg-gray-50/50 rounded-2xl rounded-tl-none text-sm font-bold text-gray-600 border border-gray-50">
                                                        {comment.content}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Comment Input */}
                                <div className="p-6 bg-gray-50 border-t border-gray-100">
                                    <div className="relative group">
                                        <textarea
                                            placeholder="Write your clinical observation..."
                                            className="w-full p-5 bg-white border border-gray-100 rounded-[28px] text-sm font-bold focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue outline-none transition-all shadow-sm pr-16 min-h-[100px]"
                                            value={newComment}
                                            onChange={(e) => setNewComment(e.target.value)}
                                        />
                                        <button
                                            disabled={isCommenting || !newComment.trim()}
                                            onClick={handleAddComment}
                                            className="absolute bottom-4 right-4 w-12 h-12 bg-brand-blue text-white rounded-2xl flex items-center justify-center shadow-lg shadow-brand-blue/30 hover:scale-110 active:scale-95 transition-all disabled:opacity-50"
                                        >
                                            {isCommenting ? <RefreshCwIcon className="animate-spin" size={20} /> : <SendIcon size={20} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
