"use client";
import { MapContainer, TileLayer, CircleMarker, Popup, Rectangle } from "react-leaflet";
import type { Candidate } from "./types";
const bounds: Record<string, [[number,number],[number,number]]> = { Afar:[[13,39],[15,41]], Atacama:[[-24,-69],[-22,-67]] };
const landmark: Record<string,{name:string;lat:number;lon:number}> = { Afar:{name:"Dallol",lat:14.242,lon:40.3},Atacama:{name:"San Pedro de Atacama",lat:-22.93222,lon:-68.21333} };
const tiles: Record<string,{url:string;attribution:string}> = {
 "Dark CARTO":{url:"https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'},
 "Satellite · Esri":{url:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",attribution:"Tiles &copy; Esri"},
 "Terrain · OpenTopoMap":{url:"https://tile.opentopomap.org/{z}/{x}/{y}.png",attribution:'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap'}
};
function markerColor(distance:number){const t=Math.max(0,Math.min(1,(distance-8.4)/2));const stops=["#f6d55c","#ed7d3a","#a23b72","#3b1b5a"];const i=Math.min(2,Math.floor(t*3));return stops[i];}
export default function MapView({region,items,selectedId,onSelect,basemap}:{region:"Afar"|"Atacama";items:readonly Candidate[];selectedId:string;onSelect:(id:string)=>void;basemap:string}){
 const b=bounds[region],center: [number,number]=[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],site=landmark[region],tile=tiles[basemap];
 return <div className="map-shell"><MapContainer key={region+"-"+basemap} center={center} zoom={7} scrollWheelZoom className="leaflet-map">
 {tile&&<TileLayer attribution={tile.attribution} url={tile.url} />}
 <Rectangle bounds={b} pathOptions={{color:"#91a0ad",weight:1.5,dashArray:"7 7",fill:false}} />
 {items.map(p=><CircleMarker key={p.id} center={[p.lat,p.lon]} radius={p.id===selectedId?11:7} pathOptions={{color:p.id===selectedId?"#ffffff":"#101721",weight:p.id===selectedId?3:1,fillColor:p.id===selectedId?"#d9694a":markerColor(p.distance),fillOpacity:.95}} eventHandlers={{click:()=>onSelect(p.id)}}><Popup><strong>{p.id}</strong><br/>Overall rank #{p.rank}<br/>Distance {p.distance.toFixed(3)}<br/>{p.lat.toFixed(5)}°, {p.lon.toFixed(5)}°</Popup></CircleMarker>)}
 <CircleMarker center={[site.lat,site.lon]} radius={5} pathOptions={{color:"#4fb3b0",fillColor:"#4fb3b0",fillOpacity:1}}><Popup>{site.name} · reference landmark, not a candidate</Popup></CircleMarker>
 </MapContainer><div className="map-legend"><span><i className="legend-dot best"/> Lower distance</span><span><i className="legend-dot middle"/> Higher distance</span><span><i className="legend-dot selected"/> Selected</span></div></div>;
}
