import React from 'react';
import { X } from 'lucide-react';
import { ROW_CONFIGS, THEATRE_SEATS } from '../data/seats';

export function SeatMapModal({ isOpen, onClose, selectedSeat, onSelectSeat }) {
  if (!isOpen) return null;

  return (
    <div className="seatmap-backdrop" onClick={onClose}>
      <div className="glass-panel seatmap-modal" onClick={(e) => e.stopPropagation()}>
        <div className="stream-header">
          <span className="stream-title">Auditorium Seat Map</span>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close seat map">
            <X size={16} />
          </button>
        </div>

        <div>
          <div className="mini-screen" />
          <div className="mini-screen-label">Curved Cinema Screen</div>
        </div>

        <div className="mini-grid">
          {ROW_CONFIGS.map((row) => {
            const rowSeats = THEATRE_SEATS.filter((s) => s.row === row.label);
            const half = Math.floor(rowSeats.length / 2);
            const left = rowSeats.slice(0, half);
            const right = rowSeats.slice(half);

            return (
              <div key={row.label} className="mini-row">
                <span className="mini-row-label">{row.label}</span>
                {left.map((seat) => (
                  <button
                    key={seat.id}
                    type="button"
                    title={`${seat.row}${seat.number} — ${seat.note}`}
                    className={`mini-seat ${
                      seat.isRecliner ? 'mini-recliner' : seat.tier === 'vip' ? 'mini-vip' : ''
                    } ${selectedSeat?.id === seat.id ? 'mini-selected' : ''}`}
                    onClick={() => {
                      onSelectSeat(seat);
                      onClose();
                    }}
                  >
                    {seat.number}
                  </button>
                ))}
                <span className="mini-aisle" />
                {right.map((seat) => (
                  <button
                    key={seat.id}
                    type="button"
                    title={`${seat.row}${seat.number} — ${seat.note}`}
                    className={`mini-seat ${
                      seat.isRecliner ? 'mini-recliner' : seat.tier === 'vip' ? 'mini-vip' : ''
                    } ${selectedSeat?.id === seat.id ? 'mini-selected' : ''}`}
                    onClick={() => {
                      onSelectSeat(seat);
                      onClose();
                    }}
                  >
                    {seat.number}
                  </button>
                ))}
                <span className="mini-row-label">{row.label}</span>
              </div>
            );
          })}
        </div>

        <div className="legend-row">
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(190, 18, 60, 0.7)' }} />
            Standard
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(217, 119, 6, 0.75)' }} />
            VIP
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(147, 51, 234, 0.85)' }} />
            Recliner (Row F)
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#0ea5e9' }} />
            Yours
          </span>
        </div>
      </div>
    </div>
  );
}
