import { useState } from 'react';

// Shows the vehicle photo, or a simple placeholder when there is none / it fails to load.
export default function VehicleImage({ vehicle, className = 'h-44' }) {
  const [failed, setFailed] = useState(false);
  if (vehicle?.image && !failed) {
    return <img src={vehicle.image} alt={vehicle.name} className={`${className} w-full object-cover`} onError={() => setFailed(true)} />;
  }
  return (
    <div className={`${className} flex w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200`}>
      <svg viewBox="0 0 24 24" className="h-16 w-16 fill-slate-400" aria-hidden="true">
        <path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1zm2.1 0h9.8l-1.2-3.6a.5.5 0 0 0-.5-.4H8.8a.5.5 0 0 0-.5.4L7.1 11z" />
      </svg>
    </div>
  );
}
