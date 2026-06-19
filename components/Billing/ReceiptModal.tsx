"use client";

import React from 'react';
import { jsPDF } from 'jspdf';
import { Download, X, Printer, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface ReceiptModalProps {
  patient: any;
  service: any;
  payment: any;
  onClose: () => void;
}

export default function ReceiptModal({ patient, service, payment, onClose }: ReceiptModalProps) {
  const [generating, setGenerating] = React.useState(false);

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      // Header
      doc.setFontSize(22);
      doc.setTextColor(59, 130, 246); // Brand Blue
      doc.text('DENTAL PRACTICE', pageWidth / 2, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text('Professional Dental Care Services', pageWidth / 2, 27, { align: 'center' });

      doc.setDrawColor(230);
      doc.line(15, 35, pageWidth - 15, 35);

      // Receipt Info
      doc.setFontSize(16);
      doc.setTextColor(31, 41, 55);
      doc.text('OFFICIAL RECEIPT', 15, 45);

      doc.setFontSize(10);
      doc.text(`Receipt No: REC-${payment.id.substring(0, 8).toUpperCase()}`, pageWidth - 15, 45, { align: 'right' });
      doc.text(`Date: ${new Date(payment.createdAt).toLocaleDateString()}`, pageWidth - 15, 52, { align: 'right' });

      // Patient Section
      doc.setFontSize(12);
      doc.text('BILL TO:', 15, 65);
      doc.setFontSize(11);
      doc.text(`${patient.firstName} ${patient.lastName}`, 15, 72);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Patient ID: ${patient.id}`, 15, 78);

      // Table Header
      doc.setFillColor(249, 250, 251);
      doc.rect(15, 90, pageWidth - 30, 10, 'F');
      doc.setTextColor(31, 41, 55);
      doc.setFont('helvetica', 'bold');
      doc.text('Service Description', 20, 96);
      doc.text('Amount Paid', pageWidth - 20, 96, { align: 'right' });

      // Table Content
      doc.setFont('helvetica', 'normal');
      doc.text(service?.name || service?.testName || 'Dental Procedure', 20, 110);
      doc.text(`${Number(payment.amountPaid).toLocaleString()} ETB`, pageWidth - 20, 110, { align: 'right' });

      doc.line(15, 120, pageWidth - 15, 120);

      // Summary
      doc.setFont('helvetica', 'bold');
      doc.text('Total Paid:', pageWidth - 60, 130);
      doc.text(`${Number(payment.amountPaid).toLocaleString()} ETB`, pageWidth - 20, 130, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.text('Balance Remaining:', pageWidth - 60, 137);
      doc.text(`${Number(payment.remainingBalance).toLocaleString()} ETB`, pageWidth - 20, 137, { align: 'right' });

      // Payment Details
      let yPos = 145;
      doc.setFont('helvetica', 'bold');
      doc.text('Payment Details:', 15, yPos);
      yPos += 7;
      doc.setFont('helvetica', 'normal');
      doc.text(`Method: ${payment.method}`, 15, yPos);
      yPos += 6;
      if (payment.bankName) {
        doc.text(`Bank: ${payment.bankName}`, 15, yPos);
        yPos += 6;
      }
      if (payment.ftNumber) {
        doc.text(`FT Number: ${payment.ftNumber}`, 15, yPos);
        yPos += 6;
      }
      if (payment.companyName) {
        doc.text(`Company: ${payment.companyName}`, 15, yPos);
        yPos += 6;
      }
      if (payment.note) {
        const noteLines = doc.splitTextToSize(payment.note, pageWidth - 30);
        doc.text(`Note: ${noteLines[0]}`, 15, yPos);
        for (let i = 1; i < noteLines.length; i++) {
          yPos += 6;
          doc.text(`      ${noteLines[i]}`, 15, yPos);
        }
        yPos += 6;
      }

      // Footer
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text('Thank you for choosing our dental practice for your care.', pageWidth / 2, yPos + 15, { align: 'center' });
      doc.text('Maintain your beautiful smile!', pageWidth / 2, yPos + 22, { align: 'center' });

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
      <div className="bg-white p-8 rounded-2xl w-full max-w-lg shadow-2xl relative border border-gray-100">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
          <X size={24} />
        </button>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-brand-blue/10 rounded-full flex items-center justify-center text-brand-blue">
            <Printer size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Payment Confirmed</h2>
            <p className="text-gray-500 text-sm">Download or print the patient receipt below.</p>
          </div>
        </div>

        <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 mb-8 space-y-4">
          <div className="flex justify-between">
            <span className="text-gray-400 text-sm font-medium">Patient</span>
            <span className="text-gray-800 font-bold">{patient.firstName} {patient.lastName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400 text-sm font-medium">Service</span>
            <span className="text-gray-800 font-bold">{service?.name || service?.testName || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400 text-sm font-medium">Method</span>
            <span className="text-gray-800 font-bold">{payment.method}</span>
          </div>
          {payment.bankName && (
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm font-medium">Bank</span>
              <span className="text-gray-800 font-bold">{payment.bankName}</span>
            </div>
          )}
          {payment.ftNumber && (
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm font-medium">FT Number</span>
              <span className="text-gray-800 font-bold">{payment.ftNumber}</span>
            </div>
          )}
          {payment.companyName && (
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm font-medium">Company</span>
              <span className="text-gray-800 font-bold">{payment.companyName}</span>
            </div>
          )}
          {payment.note && (
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm font-medium">Note</span>
              <span className="text-gray-800 font-bold">{payment.note}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-400 text-sm font-medium">Amount Paid</span>
            <span className="text-brand-blue font-black text-lg">{Number(payment.amountPaid).toLocaleString()} ETB</span>
          </div>
        </div>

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
