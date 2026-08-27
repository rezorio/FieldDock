import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { roleColor, roleLabel } from '../../utils/roles';

const makeIcon = (color, selected) =>
  L.divIcon({
    className: '',
    html: `<div style="
      width:${selected ? 22 : 16}px;height:${selected ? 22 : 16}px;
      border-radius:50%;background:${color};
      border:2px solid #E8E4D9;box-shadow:0 1px 3px rgba(0,0,0,.45);
    "></div>`,
    iconSize: [selected ? 22 : 16, selected ? 22 : 16],
    iconAnchor: [selected ? 11 : 8, selected ? 11 : 8],
  });

const gateIcon = L.divIcon({
  className: '',
  html: `<div style="
    min-width:28px;height:28px;padding:0 6px;display:flex;align-items:center;justify-content:center;
    background:#D4A017;color:#1C1917;font:600 11px 'IBM Plex Sans',sans-serif;
    border:2px solid #E8E4D9;
  ">GATE</div>`,
  iconSize: [48, 28],
  iconAnchor: [24, 14],
});

function FitView({ me, gate }) {
  const map = useMap();
  useEffect(() => {
    if (me?.lat && gate?.lat) {
      const bounds = L.latLngBounds([
        [me.lat, me.lng],
        [gate.lat, gate.lng],
      ]);
      map.fitBounds(bounds, { padding: [80, 80] });
    } else if (me?.lat) {
      map.setView([me.lat, me.lng], 16);
    } else if (gate?.lat) {
      map.setView([gate.lat, gate.lng], 16);
    }
  }, [me?.lat, me?.lng, gate?.lat, gate?.lng, map]);
  return null;
}

const HarvestMapView = ({ members, mySocketId, gate, route }) => {
  const me = members.find((m) => m.socketId === mySocketId);
  const center = me?.lat
    ? [me.lat, me.lng]
    : gate?.lat
      ? [gate.lat, gate.lng]
      : [14.5995, 120.9842];

  let polylineCoords = [];
  if (route?.features?.[0]) {
    polylineCoords = route.features[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  }

  return (
    <MapContainer center={center} zoom={15} style={{ height: '100%', width: '100%' }}>
      <FitView me={me} gate={gate} />
      <TileLayer
        attribution="Esri"
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      />
      {gate?.lat && (
        <Marker position={[gate.lat, gate.lng]} icon={gateIcon}>
          <Popup>{gate.label || 'Loading gate'}</Popup>
        </Marker>
      )}
      {members.map((m) =>
        m.lat != null && m.lng != null ? (
          <Marker
            key={m.socketId}
            position={[m.lat, m.lng]}
            icon={makeIcon(roleColor(m.role), m.socketId === mySocketId)}
          >
            <Popup>
              <strong>{m.displayName}</strong>
              <br />
              {roleLabel(m.role)}
              {m.truckLabel ? ` · ${m.truckLabel}` : ''}
            </Popup>
          </Marker>
        ) : null
      )}
      {polylineCoords.length > 0 && (
        <Polyline positions={polylineCoords} pathOptions={{ color: '#2F5D62', weight: 5 }} />
      )}
    </MapContainer>
  );
};

export default HarvestMapView;
