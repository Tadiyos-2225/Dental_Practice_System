"use client";

import React from 'react';
import { jsPDF } from 'jspdf';
import { Download, X, Printer, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface SplitEntry {
  amountPaid: number;
  method: string;
  bankName: string | null;
  ftNumber: string | null;
  companyName: string | null;
  note: string | null;
}

interface ReceiptModalProps {
  patient: any;
  service: any;
  payment: any; // Payment object — may have .splits[] for split payments
  onClose: () => void;
}

export default function ReceiptModal({ patient, service, payment, onClose }: ReceiptModalProps) {
  const [generating, setGenerating] = React.useState(false);

  // Determine if this is a split payment (check requestedService.payments or payment.splits)
  const servicePayments = payment.requestedService?.payments || payment.splits || [];
  const isSplit = Array.isArray(servicePayments) && servicePayments.length > 1;
  const splits: SplitEntry[] = isSplit
    ? servicePayments
    : [{
        amountPaid: payment.amountPaid,
        method: payment.method,
        bankName: payment.bankName,
        ftNumber: payment.ftNumber,
        companyName: payment.companyName,
        note: payment.note,
      }];

  const totalPaid = splits.reduce((sum: number, s: SplitEntry) => sum + Number(s.amountPaid), 0);

  const methodLabel = (s: SplitEntry) => {
    let label = s.method;
    if (s.bankName) label += ` (${s.bankName})`;
    if (s.companyName) label += ` (${s.companyName})`;
    return label;
  };

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      // ── Header ──
      doc.setFontSize(22);
      doc.setTextColor(59, 130, 246);
      doc.text('DENTAL PRACTICE', pageWidth / 2, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text('Professional Dental Care Services', pageWidth / 2, 27, { align: 'center' });

      doc.setDrawColor(230);
      doc.line(15, 33, pageWidth - 15, 33);

      // ── Receipt Info ──
      doc.setFontSize(16);
      doc.setTextColor(31, 41, 55);
      doc.text('OFFICIAL RECEIPT', 15, 43);

      doc.setFontSize(10);
      doc.text(`Receipt No: REC-${payment.id.substring(0, 8).toUpperCase()}`, pageWidth - 15, 43, { align: 'right' });
      doc.text(`Date: ${new Date(payment.createdAt).toLocaleDateString()}`, pageWidth - 15, 50, { align: 'right' });

      // ── Bill To ──
      doc.setFontSize(12);
      doc.setTextColor(31, 41, 55);
      doc.text('BILL TO:', 15, 63);
      doc.setFontSize(11);
      doc.text(`${patient.firstName} ${patient.lastName}`, 15, 70);
      doc.setFontSize(10);
      doc.setTextColor(100);
      if (patient.cardNumber) doc.text(`Card No: ${patient.cardNumber}`, 15, 76);

      // ── Service Table Header ──
      doc.setFillColor(249, 250, 251);
      doc.rect(15, 88, pageWidth - 30, 10, 'F');
      doc.setTextColor(31, 41, 55);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('Service Description', 20, 94);
      doc.text('Service Cost', pageWidth / 2, 94, { align: 'center' });
      doc.text('Discount', pageWidth - 55, 94);
      doc.text('Net Total', pageWidth - 20, 94, { align: 'right' });

      // ── Service Row ──
      const serviceCost = Number(payment.serviceCost) || 0;
      const discount = Number(payment.discount) || 0;
      const netTotal = serviceCost - discount;
      doc.setFont('helvetica', 'normal');
      doc.text(service?.name || service?.testName || 'Dental Procedure', 20, 106);
      doc.text(`${serviceCost.toLocaleString()} ETB`, pageWidth / 2, 106, { align: 'center' });
      doc.text(discount > 0 ? `-${discount.toLocaleString()} ETB` : '—', pageWidth - 55, 106);
      doc.text(`${netTotal.toLocaleString()} ETB`, pageWidth - 20, 106, { align: 'right' });

      doc.setDrawColor(200);
      doc.line(15, 112, pageWidth - 15, 112);

      // ── Payment Methods Section ──
      let yPos = 120;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(31, 41, 55);
      doc.text(isSplit ? 'SPLIT PAYMENT BREAKDOWN:' : 'PAYMENT DETAILS:', 15, yPos);
      yPos += 8;

      // Column headers for split
      doc.setFillColor(243, 244, 246);
      doc.rect(15, yPos, pageWidth - 30, 8, 'F');
      doc.setFontSize(9);
      doc.text('#', 20, yPos + 5.5);
      doc.text('Method', 30, yPos + 5.5);
      doc.text('Reference / Note', pageWidth / 2 - 20, yPos + 5.5);
      doc.text('Amount', pageWidth - 20, yPos + 5.5, { align: 'right' });
      yPos += 10;

      doc.setFont('helvetica', 'normal');
      splits.forEach((s: SplitEntry, i: number) => {
        const ref = [
          s.ftNumber ? `FT: ${s.ftNumber}` : null,
          s.companyName ? `Co: ${s.companyName}` : null,
          s.note ? `Note: ${s.note}` : null,
        ].filter(Boolean).join(' | ') || '—';

        doc.text(`${i + 1}`, 20, yPos + 5.5);
        doc.text(methodLabel(s), 30, yPos + 5.5);
        const refLines = doc.splitTextToSize(ref, pageWidth / 2 - 10);
        doc.text(refLines[0], pageWidth / 2 - 20, yPos + 5.5);
        doc.text(`${Number(s.amountPaid).toLocaleString()} ETB`, pageWidth - 20, yPos + 5.5, { align: 'right' });

        doc.setDrawColor(240);
        doc.line(15, yPos + 9, pageWidth - 15, yPos + 9);
        yPos += 10;
      });

      // ── Totals ──
      yPos += 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('Total Paid:', pageWidth - 60, yPos);
      doc.setTextColor(22, 163, 74);
      doc.text(`${totalPaid.toLocaleString()} ETB`, pageWidth - 20, yPos, { align: 'right' });

      yPos += 8;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100);
      doc.text('Remaining:', pageWidth - 60, yPos);
      doc.setTextColor(Number(payment.remainingBalance) > 0 ? 220 : 100, Number(payment.remainingBalance) > 0 ? 38 : 100, 38);
      doc.text(`${Number(payment.remainingBalance).toLocaleString()} ETB`, pageWidth - 20, yPos, { align: 'right' });

      // ── Footer ──
      doc.setFontSize(9);
      doc.setTextColor(150);
      yPos += 20;
      doc.line(15, yPos, pageWidth - 15, yPos);
      yPos += 7;
      doc.text('Thank you for choosing our dental practice for your care.', pageWidth / 2, yPos, { align: 'center' });
      doc.text('Maintain your beautiful smile! — Keep this receipt for your records.', pageWidth / 2, yPos + 6, { align: 'center' });

      doc.save(`Receipt_${patient.lastName}_${payment.id.substring(0, 5)}.pdf`);
      toast.success('Receipt generated successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate PDF receipt');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-[100] p-4 backdrop-blur-sm">
      <div className="bg-white p-8 rounded-2xl w-full max-w-lg shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
          <X size={24} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-brand-blue/10 rounded-full flex items-center justify-center text-brand-blue">
            <Printer size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Payment Receipt</h2>
            <p className="text-gray-500 text-sm">
              {isSplit ? `Split payment — ${splits.length} methods` : 'Single payment'} · {new Date(payment.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Patient & Service */}
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-400 text-sm font-medium">Patient</span>
            <span className="text-gray-800 font-bold">{patient.firstName} {patient.lastName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400 text-sm font-medium">Service</span>
            <span className="text-gray-800 font-bold">{service?.name || service?.testName || 'N/A'}</span>
          </div>
          {payment.serviceCost > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm font-medium">Service Cost</span>
              <span className="text-gray-700 font-semibold">{Number(payment.serviceCost).toLocaleString()} ETB</span>
            </div>
          )}
          {payment.discount > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm font-medium">Discount</span>
              <span className="text-purple-600 font-semibold">−{Number(payment.discount).toLocaleString()} ETB</span>
            </div>
          )}
        </div>

        {/* Payment Methods */}
        <div className="mb-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
            {isSplit ? 'Split Payment Breakdown' : 'Payment Details'}
          </h3>
          <div className="space-y-2">
            {splits.map((s: SplitEntry, i: number) => (
              <div key={i} className="bg-gray-50 rounded-xl border border-gray-100 p-4">
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    {isSplit && (
                      <span className="w-5 h-5 rounded-full bg-brand-blue text-white text-[10px] font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                    )}
                    <span className="text-xs font-bold text-gray-800 uppercase tracking-tight">{s.method}</span>
                  </div>
                  <span className="text-brand-blue font-black text-base">{Number(s.amountPaid).toLocaleString()} ETB</span>
                </div>
                {s.bankName && <p className="text-xs text-gray-500 ml-7">Bank: {s.bankName}</p>}
                {s.ftNumber && <p className="text-xs text-gray-500 ml-7">FT No: {s.ftNumber}</p>}
                {s.companyName && <p className="text-xs text-gray-500 ml-7">Company: {s.companyName}</p>}
                {s.note && <p className="text-xs text-gray-400 italic ml-7">Note: {s.note}</p>}
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="border-t border-gray-100 pt-4 mb-6 space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-500 font-semibold">Total Paid</span>
            <span className="text-green-600 font-black text-lg">{totalPaid.toLocaleString()} ETB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500 text-sm">Balance Remaining</span>
            <span className={`font-bold text-sm ${Number(payment.remainingBalance) > 0 ? 'text-red-500' : 'text-green-600'}`}>
              {Number(payment.remainingBalance).toLocaleString()} ETB
            </span>
          </div>
        </div>

        {/* Download Button */}
        <button
          onClick={generatePDF}
          disabled={generating}
          className="w-full bg-brand-blue text-white py-4 rounded-xl font-black text-sm shadow-xl shadow-brand-blue/20 hover:bg-opacity-90 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          {generating ? <Loader2 className="animate-spin h-5 w-5" /> : <Download size={20} />}
          {generating ? 'Generating Receipt...' : 'Download PDF Receipt'}
        </button>
      </div>
    </div>
  );
}
