import React, { useRef, useState } from 'react';

export function MobileJoystick({ joystickRef }) {
  const baseRef = useRef(null);
  const activePointerId = useRef(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  const maxRadius = 40;

  const updateFromClientPos = (clientX, clientY) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });

    // Normalize with slight deadzone (0.12)
    const nx = dx / maxRadius;
    const ny = -dy / maxRadius; // Up on joystick = +1 forward
    const mag = Math.hypot(nx, ny);
    if (mag < 0.12) {
      joystickRef.current = { x: 0, y: 0 };
    } else {
      joystickRef.current = { x: nx, y: ny };
    }
  };

  const resetStick = () => {
    activePointerId.current = null;
    setIsActive(false);
    setKnobOffset({ x: 0, y: 0 });
    joystickRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={baseRef}
      className={`joystick-base ${isActive ? 'joystick-active' : ''}`}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        activePointerId.current = e.pointerId;
        setIsActive(true);
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        resetStick();
      }}
      role="application"
      aria-label="Movement Joystick"
    >
      <div className="joystick-crosshair" />
      <div
        className="joystick-knob"
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
      />
      <span className="joystick-hint">MOVE</span>
    </div>
  );
}
