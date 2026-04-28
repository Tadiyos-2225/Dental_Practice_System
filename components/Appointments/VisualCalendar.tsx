"use client";

import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import api from '@/lib/api';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface VisualCalendarProps {
  onEventClick?: (id: number) => void;
}

export default function VisualCalendar({ onEventClick }: VisualCalendarProps) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments');
      const formattedEvents = res.data.map((app: any) => ({
        id: app.id.toString(),
        title: `${app.patient?.firstName} ${app.patient?.lastName} - ${app.service?.name || 'General'}`,
        start: app.appointmentDate,
        end: app.endTime || new Date(new Date(app.appointmentDate).getTime() + (app.duration || 30) * 60000),
        backgroundColor: getStatusColor(app.status, app.checkInStatus),
        borderColor: 'transparent',
        extendedProps: {
          status: app.status,
          checkInStatus: app.checkInStatus,
          patient: app.patient,
          service: app.service,
          operatory: app.operatory
        }
      }));
      setEvents(formattedEvents);
    } catch (error) {
      toast.error('Failed to load appointments for calendar');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string, checkInStatus: string) => {
    if (checkInStatus === 'In-Progress') return '#10b981'; // Green
    if (checkInStatus === 'Waiting') return '#f59e0b'; // Yellow/Amber
    if (status === 'Cancelled') return '#ef4444'; // Red
    return '#3b82f6'; // Blue (Default)
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  if (loading) {
    return (
      <div className="h-[600px] flex items-center justify-center bg-white rounded-2xl border border-gray-100">
        <Loader2 className="w-10 h-10 text-brand-blue animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 visual-calendar-container">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay'
        }}
        events={events}
        eventClick={(info) => onEventClick && onEventClick(parseInt(info.event.id))}
        height="auto"
        slotMinTime="08:00:00"
        slotMaxTime="20:00:00"
        allDaySlot={false}
        nowIndicator={true}
        expandRows={true}
        eventTimeFormat={{
          hour: 'numeric',
          minute: '2-digit',
          meridiem: 'short'
        }}
      />
      <style jsx global>{`
        .visual-calendar-container .fc {
          --fc-button-bg-color: #3b82f6;
          --fc-button-border-color: #3b82f6;
          --fc-button-hover-bg-color: #2563eb;
          --fc-button-hover-border-color: #2563eb;
          --fc-button-active-bg-color: #1d4ed8;
          --fc-button-active-border-color: #1d4ed8;
          --fc-border-color: #f3f4f6;
          font-family: inherit;
        }
        .visual-calendar-container .fc-toolbar-title {
          font-size: 1.25rem !important;
          font-weight: 700 !important;
          color: #1f2937;
        }
        .visual-calendar-container .fc-event {
          cursor: pointer;
          padding: 2px 4px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}
