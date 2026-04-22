"use client";
import React, { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

interface Seat {
  id: string;
  seatNumber: string;
  status: 'AVAILABLE' | 'LOCKED' | 'SOLD';
}

export default function SeatMap({ eventId }: { eventId: string }) {
  const [seats, setSeats] = useState<Seat[]>([]);
  const socket = useRef<Socket | null>(null);

  useEffect(() => {
    socket.current = io('http://localhost:3001');
    socket.current.emit('joinEvent', eventId);

    socket.current.on('seatUpdate', ({ seatId, status }) => {
      setSeats(prev => prev.map(s => s.id === seatId ? { ...s, status } : s));
    });

    return () => {
      socket.current?.disconnect();
    };
  }, [eventId]);

  const handleSeatClick = async (seat: Seat) => {
    if (seat.status !== 'AVAILABLE') return;

    try {
      const response = await fetch('http://localhost:3001/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seatId: seat.id, eventId, userId: 'mock-user-id' }),
      });
      
      if (!response.ok) throw new Error('Failed to reserve seat');
      
      // Update local state immediately for better UX
      setSeats(prev => prev.map(s => s.id === seat.id ? { ...s, status: 'LOCKED' } : s));
    } catch (error) {
      console.error(error);
      alert('Seat is no longer available');
    }
  };

  return (
    <div className="p-8 bg-slate-900 rounded-xl border border-slate-800">
      <h2 className="text-xl font-bold text-white mb-6">Select Your Seats</h2>
      <div className="grid grid-cols-10 gap-3">
        {seats.map(seat => (
          <button
            key={seat.id}
            onClick={() => handleSeatClick(seat)}
            className={`
              w-10 h-10 rounded-md flex items-center justify-center text-xs font-bold transition-all
              ${seat.status === 'AVAILABLE' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30' : ''}
              ${seat.status === 'LOCKED' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50 cursor-not-allowed' : ''}
              ${seat.status === 'SOLD' ? 'bg-slate-700 text-slate-500 border border-slate-600 cursor-not-allowed' : ''}
            `}
          >
            {seat.seatNumber}
          </button>
        ))}
      </div>
      <div className="mt-8 flex gap-6 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-emerald-500/20 border border-emerald-500/50" />
          Available
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-amber-500/20 border border-amber-500/50" />
          Locked
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-slate-700 border border-slate-600" />
          Sold
        </div>
      </div>
    </div>
  );
}
