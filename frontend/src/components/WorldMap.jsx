import React, { useRef, forwardRef } from 'react'
import { Tooltip } from 'antd'

// Mercator-like projection: lat/lng → SVG viewBox (1000×500)
function project(lat, lng) {
  const x = (parseFloat(lng) + 180) * (1000 / 360)
  const y = (90 - parseFloat(lat)) * (500 / 180)
  return { x, y }
}

// Simplified world continent outlines (equirectangular, 1000×500 viewport)
const CONTINENT_PATHS = [
  // North America
  'M 80,60 L 120,50 160,55 200,50 230,60 260,55 280,70 300,65 320,80 330,95 340,80 350,90 345,110 330,120 310,130 290,140 280,155 270,170 260,175 240,180 220,185 200,175 185,180 170,190 155,195 140,185 130,175 120,165 110,170 100,160 90,145 80,130 70,115 65,100 70,80 Z',
  // South America
  'M 240,195 L 260,190 280,195 295,210 305,230 310,250 315,270 310,290 305,310 295,330 285,345 275,355 265,360 255,355 248,340 242,320 238,300 235,280 232,260 230,240 232,220 235,205 Z',
  // Europe
  'M 460,55 L 475,50 490,55 505,52 520,58 535,55 545,65 540,75 530,80 525,90 535,95 530,105 520,110 510,115 500,112 490,108 480,105 475,95 470,85 465,75 460,65 Z',
  // Africa
  'M 465,130 L 480,125 500,128 520,130 535,140 545,155 550,175 555,195 555,215 550,235 545,255 540,275 530,290 520,300 510,305 500,300 490,290 480,275 475,255 470,235 468,215 465,195 462,175 460,155 462,140 Z',
  // Asia
  'M 545,45 L 570,40 600,38 640,42 680,40 720,45 755,42 780,50 810,48 835,55 850,50 870,58 880,65 890,60 900,70 895,85 885,95 870,100 860,110 845,115 830,120 815,125 800,122 785,125 770,130 755,125 740,128 725,135 710,140 695,135 680,130 665,128 650,132 640,128 625,125 610,120 595,115 580,112 565,108 555,100 545,90 540,80 542,65 Z',
  // India subcontinent
  'M 660,135 L 675,132 690,138 700,150 705,165 700,180 690,190 680,195 670,190 662,178 658,165 655,150 Z',
  // Southeast Asia / Indonesia
  'M 740,145 L 755,140 770,145 780,150 790,155 800,160 810,158 820,162 830,165 835,172 825,175 810,172 795,170 780,168 765,165 750,160 742,152 Z',
  // Australia
  'M 790,250 L 815,240 840,242 860,248 875,258 885,272 888,290 882,305 870,315 855,320 838,322 820,318 805,310 795,298 790,285 788,268 Z',
  // Japan
  'M 878,82 L 882,75 888,78 892,85 895,95 892,105 888,112 882,108 880,100 878,90 Z',
  // UK / Ireland
  'M 468,60 L 472,55 478,58 480,65 476,72 472,68 Z',
  // Greenland
  'M 330,30 L 350,25 370,28 385,35 390,45 382,52 370,55 355,52 342,48 335,40 Z',
  // New Zealand
  'M 918,305 L 922,298 928,302 930,312 926,320 920,318 Z',
]

const WorldMap = forwardRef(function WorldMap({ cities = [], onPinClick }, ref) {
  const visited = cities.filter((c) => c.status === 'visited')
  const wanted = cities.filter((c) => c.status === 'wanted')

  return (
    <div className="map-container" ref={ref}>
      <div className="map-svg-wrapper">
        <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="ocean" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E8DDD0" />
              <stop offset="100%" stopColor="#F0E6D8" />
            </linearGradient>
            <filter id="pinShadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.2" />
            </filter>
          </defs>

          <rect width="1000" height="500" fill="url(#ocean)" />

          {/* Grid lines */}
          {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
            <line key={`vl${x}`} x1={x} y1={0} x2={x} y2={500} stroke="#D8CFC2" strokeWidth={0.5} opacity={0.4} />
          ))}
          {[100, 200, 300, 400].map((y) => (
            <line key={`hl${y}`} x1={0} y1={y} x2={1000} y2={y} stroke="#D8CFC2" strokeWidth={0.5} opacity={0.4} />
          ))}

          {/* Equator */}
          <line x1={0} y1={250} x2={1000} y2={250} stroke="#C8B8A5" strokeWidth={0.8} strokeDasharray="8,4" opacity={0.5} />
          {/* Prime Meridian */}
          <line x1={500} y1={0} x2={500} y2={500} stroke="#C8B8A5" strokeWidth={0.8} strokeDasharray="8,4" opacity={0.5} />

          {/* Continents */}
          {CONTINENT_PATHS.map((d, i) => (
            <path key={i} d={d} fill="#D4C5B2" stroke="#C8B8A5" strokeWidth={0.8} opacity={0.6} />
          ))}

          {/* Wanted city pins (render first, below visited) */}
          {wanted.map((city) => {
            const { x, y } = project(city.latitude, city.longitude)
            return (
              <Tooltip key={`w-${city.id}`} title={`${city.name} · 想去`} placement="top">
                <g
                  className="map-pin pin-drop"
                  onClick={() => onPinClick?.(city)}
                  filter="url(#pinShadow)"
                  style={{ cursor: 'pointer' }}
                >
                  <circle cx={x} cy={y} r={6} fill="#5B9BD5" stroke="white" strokeWidth={1.5} />
                  <circle cx={x} cy={y} r={2.5} fill="white" opacity={0.8} />
                </g>
              </Tooltip>
            )
          })}

          {/* Visited city pins */}
          {visited.map((city) => {
            const { x, y } = project(city.latitude, city.longitude)
            return (
              <Tooltip key={`v-${city.id}`} title={`${city.name} · 去过`} placement="top">
                <g
                  className="map-pin pin-drop"
                  onClick={() => onPinClick?.(city)}
                  filter="url(#pinShadow)"
                  style={{ cursor: 'pointer' }}
                >
                  <circle cx={x} cy={y} r={7} fill="#E87461" stroke="white" strokeWidth={2} />
                  <circle cx={x} cy={y} r={3} fill="white" opacity={0.9} />
                </g>
              </Tooltip>
            )
          })}
        </svg>
      </div>
    </div>
  )
})

export default WorldMap
