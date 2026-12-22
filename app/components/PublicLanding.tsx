'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useLanguage } from '../context/LanguageContext';
import {
  EVENING,
  LOT_STEPS,
  MILL_TYPES,
  ROOMS,
  ROUTE,
  SCHEDULE,
  STOPS,
  type RoomItem,
} from '../landing/landingData';
import { getLandingCopy } from '../landing/landingI18n';
import '../landing/landing.css';

const LanguageSelector = dynamic(() => import('./LanguageSelector'), { ssr: false });

function renderFurniture(r: RoomItem) {
  const stack = (x: number, y: number, w: number, h: number) => (
    <g key={`st-${x}-${y}`}>
      <rect x={x} y={y} width={w} height={h} />
      <path d={`M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}`} />
    </g>
  );
  const chair = (x: number, y: number) => (
    <rect key={`ch-${x}-${y}`} x={x - 7} y={y - 7} width={14} height={14} rx={4} />
  );
  const desk = (x: number, y: number, w: number, h: number) => (
    <rect key={`dk-${x}-${y}`} x={x} y={y} width={w} height={h} />
  );

  switch (r.id) {
    case 'gate':
      return (
        <>
          {desk(r.x + 16, r.y + 18, 46, 40)}
          {chair(r.x + 39, r.y + 40)}
          <path d={`M${r.x + 76} ${r.y + 24}h40M${r.x + 76} ${r.y + 34}h40`} />
          <path className="boom" d={`M${r.x + 2} ${r.y + r.h + 22}H${r.x + r.w - 6}`} />
          <circle cx={r.x + 2} cy={r.y + r.h + 22} r={6} />
        </>
      );
    case 'weigh':
      return (
        <>
          <rect className="hatch" x={r.x + 70} y={r.y + 16} width={230} height={62} />
          <rect x={r.x + 82} y={r.y + 26} width={34} height={42} rx={4} />
          <rect x={r.x + 120} y={r.y + 22} width={166} height={50} />
          <path d={`M${r.x + 120} ${r.y + 34}h166M${r.x + 120} ${r.y + 60}h166`} />
          {desk(r.x + 12, r.y + 22, 40, 40)}
          {chair(r.x + 32, r.y + 70)}
        </>
      );
    case 'lab':
      return (
        <>
          {desk(r.x + 14, r.y + 18, r.w - 28, 30)}
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={r.x + 34 + i * 30} cy={r.y + 33} r={8} />
          ))}
          {desk(r.x + 40, r.y + 80, 90, 50)}
          {chair(r.x + 60, r.y + 142)}
          {chair(r.x + 110, r.y + 142)}
          <rect x={r.x + 146} y={r.y + 84} width={26} height={40} />
          <circle cx={r.x + 159} cy={r.y + 98} r={7} />
        </>
      );
    case 'paddy':
      return (
        <>
          {[0, 1, 2, 3].map((b) => {
            const bx = r.x + 14 + b * 78;
            return (
              <g key={b}>
                {stack(bx, r.y + 18, 66, 56)}
                {stack(bx, r.y + 82, 66, 56)}
                <text className="mono tiny" x={bx + 33} y={r.y + 158}>
                  B{b + 1}
                </text>
              </g>
            );
          })}
          <path className="dash" d={`M${r.x + 87} ${r.y + 14}v150M${r.x + 165} ${r.y + 14}v150M${r.x + 243} ${r.y + 14}v150`} />
        </>
      );
    case 'mill':
      return (
        <>
          <path className="dash" d={`M${r.x + 30} ${r.y + 62}H${r.x + r.w - 30}`} />
          {[0, 1, 2].map((i) => stack(r.x + 18 + i * 104, r.y + 18, 26, 26))}
          <rect x={r.x + 58} y={r.y + 84} width={66} height={48} />
          <circle cx={r.x + 78} cy={r.y + 108} r={12} />
          <circle cx={r.x + 104} cy={r.y + 108} r={12} />
          <rect x={r.x + 140} y={r.y + 84} width={66} height={48} />
          <path d={`M${r.x + 146} ${r.y + 126}l20-36M${r.x + 162} ${r.y + 126}l20-36M${r.x + 178} ${r.y + 126}l20-36`} />
          <rect x={r.x + 222} y={r.y + 84} width={50} height={48} />
          <circle cx={r.x + 247} cy={r.y + 108} r={15} />
          <circle cx={r.x + 302} cy={r.y + 108} r={22} />
          <circle cx={r.x + 302} cy={r.y + 108} r={12} />
        </>
      );
    case 'pack':
      return (
        <>
          <rect x={r.x + 16} y={r.y + 18} width={40} height={40} />
          <circle cx={r.x + 36} cy={r.y + 38} r={11} />
          <rect x={r.x + 70} y={r.y + 22} width={58} height={30} />
          <circle cx={r.x + 112} cy={r.y + 37} r={8} />
          {[0, 1, 2].map((i) => stack(r.x + 146 + i * 36, r.y + 18, 30, 40))}
        </>
      );
    case 'rice':
      return (
        <>
          {[0, 1, 2].map((c) =>
            [0, 1].map((k) => stack(r.x + 16 + c * 80, r.y + 18 + k * 64, 68, 54))
          )}
        </>
      );
    case 'dispatch':
      return (
        <>
          <path className="thick" d={`M${r.x + 12} ${r.y + 76}H${r.x + 150}`} />
          <rect x={r.x + 24} y={r.y + 16} width={110} height={52} />
          <path d={`M${r.x + 24} ${r.y + 30}h110M${r.x + 24} ${r.y + 54}h110`} />
          {stack(r.x + 170, r.y + 18, 40, 46)}
          {stack(r.x + 218, r.y + 18, 40, 46)}
        </>
      );
    case 'office':
      return (
        <>
          {desk(r.x + 18, r.y + 20, 70, 34)}
          {chair(r.x + 53, r.y + 66)}
          {desk(r.x + 104, r.y + 20, 70, 34)}
          {chair(r.x + 139, r.y + 66)}
          <rect x={r.x + 196} y={r.y + 24} width={74} height={40} rx={18} />
          {chair(r.x + 214, r.y + 16)}
          {chair(r.x + 252, r.y + 16)}
          {chair(r.x + 214, r.y + 72)}
          {chair(r.x + 252, r.y + 72)}
        </>
      );
    case 'staff':
      return (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={r.x + 16 + i * 26} y={r.y + 18} width={22} height={30} />
          ))}
          <rect x={r.x + 20} y={r.y + 64} width={34} height={34} />
          <path d={`M${r.x + 26} ${r.y + 70}h8v8h-8zM${r.x + 40} ${r.y + 70}h8v8h-8zM${r.x + 26} ${r.y + 84}h8v8h-8zM${r.x + 42} ${r.y + 86}h4v4h-4z`} />
          <rect x={r.x + 76} y={r.y + 72} width={96} height={18} />
        </>
      );
    default:
      return <path d={`M${r.x + r.w / 2} ${r.y + 40}v44M${r.x + r.w / 2 - 22} ${r.y + 62}h44`} />;
  }
}

function SitePlanSvg({
  hatchId,
  activeId,
  onSelect,
  showTrace,
  progress,
  roomNames,
  roomWhos,
  dryingYardLabel,
}: {
  hatchId: string;
  activeId: string;
  onSelect?: (id: string) => void;
  showTrace?: boolean;
  progress?: number;
  roomNames?: Record<string, string>;
  roomWhos?: Record<string, string>;
  dryingYardLabel?: string;
}) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [pathLen, setPathLen] = useState(2600);
  const [truckPos, setTruckPos] = useState<[number, number]>([-14, 716]);

  useEffect(() => {
    if (!showTrace || !pathRef.current) return;
    const total = pathRef.current.getTotalLength();
    setPathLen(total);
    const len = Math.min(total, total * (progress ?? 0));
    const pt = pathRef.current.getPointAtLength(len);
    setTruckPos([pt.x, pt.y]);
  }, [showTrace, progress]);

  const dimsTop: [number, number, string][] = [
    [40, 330, '29 000'],
    [330, 520, '19 000'],
    [520, 760, '24 000'],
    [760, 1160, '40 000'],
  ];
  const dimsLeft: [number, number, string][] = [
    [40, 230, '19 000'],
    [250, 500, '25 000'],
    [520, 660, '14 000'],
  ];

  return (
    <svg className="plan" viewBox="-22 -16 1236 782" role="group" aria-label="Site plan of an example rice mill.">
      <defs>
        <pattern id={hatchId} width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V10" className="hl" />
        </pattern>
      </defs>
      <g className="dims">
        {dimsTop.map(([a, b, t]) => (
          <g key={t}>
            <path d={`M${a} 14H${b}M${a} 6v16M${b} 6v16M${a - 5} 19l10-10M${b - 5} 19l10-10`} />
            <text className="mono dimt" x={(a + b) / 2} y={4}>
              {t}
            </text>
          </g>
        ))}
        {dimsLeft.map(([a, b, t]) => (
          <g key={t}>
            <path d={`M8 ${a}V${b}M0 ${a}h16M0 ${b}h16M3 ${a + 5}l10-10M3 ${b + 5}l10-10`} />
            <text className="mono dimt" transform={`translate(-2 ${(a + b) / 2}) rotate(-90)`}>
              {t}
            </text>
          </g>
        ))}
      </g>
      <rect className="compound" x={22} y={22} width={1156} height={660} />
      <path className="gap" d="M36 682H176M1050 682H1168" />
      <rect className="yard" x={776} y={40} width={384} height={190} fill={`url(#${hatchId})`} />
      <text className="mono yardt" x={940} y={140}>
        {dryingYardLabel || 'Drying yard'}
      </text>
      <path className="road" d="M-22 700H1214M-22 760H1214" />
      <path className="road-c" d="M-22 730H1214" />

      {ROOMS.map((r) => (
        <g
          key={r.id}
          className={`room${r.dashed ? ' is-new' : ''}${r.open ? ' is-open' : ''}${activeId === r.id ? ' on' : ''}`}
          tabIndex={onSelect ? 0 : undefined}
          role={onSelect ? 'button' : undefined}
          onClick={() => onSelect?.(r.id)}
          onKeyDown={(e) => {
            if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onSelect(r.id);
            }
          }}
        >
          <rect className="floor" x={r.x} y={r.y} width={r.w} height={r.h} />
          <g className="furn">{renderFurniture(r)}</g>
          {!r.open && !r.dashed && (
            <path className="door" d={`M${r.x + r.w - 44} ${r.y + r.h}a40 40 0 0 1 40-40v40`} />
          )}
        </g>
      ))}

      {showTrace && (
        <>
          <path className="lot-shadow" d={ROUTE} />
          <path ref={pathRef} className="lot" d={ROUTE} />
          <path
            className="done"
            d={ROUTE}
            style={{
              strokeDasharray: pathLen,
              strokeDashoffset: pathLen * (1 - (progress ?? 0)),
            }}
          />
          <g className="truck" transform={`translate(${truckPos[0]} ${truckPos[1]})`}>
            <rect x={-22} y={-12} width={30} height={24} rx={3} />
            <rect x={10} y={-10} width={12} height={20} rx={3} />
          </g>
        </>
      )}

      <g className="labels">
        {ROOMS.map((r, i) => {
          const cx = r.x + r.w / 2;
          const ly = r.y + r.h - (r.h > 150 ? 46 : 36);
          const ky = r.y + r.h / 2 + (r.h > 150 ? 30 : 12);
          return (
            <g key={r.id} className={`lab${r.dashed ? ' is-new' : ''}${activeId === r.id ? ' on' : ''}`}>
              <text className="rname" x={cx} y={ly}>
                {roomNames?.[r.id] || r.name}
              </text>
              <text className="mono rwho" x={cx} y={ly + 23}>
                {roomWhos?.[r.id] || r.who}
              </text>
              <g className="key">
                <circle cx={cx} cy={ky} r={46} />
                <text x={cx} y={ky + 18}>
                  {i + 1}
                </text>
              </g>
            </g>
          );
        })}
      </g>
      <g className="north" transform="translate(1110 112)">
        <circle r={22} />
        <path d="M0 -30V22M0 -30l-9 18h18z" />
        <text className="mono tiny" y={42}>
          N
        </text>
      </g>
    </svg>
  );
}

function Keyplan({ id, stage = 'C' }: { id: string; stage?: string }) {
  return (
    <svg className="keyplan" viewBox="0 0 1200 700" aria-hidden="true">
      <rect className="kc" x={22} y={22} width={1156} height={660} />
      {ROOMS.filter((r) => !r.dashed).map((r) => {
        const on = id === 'all' || r.id === id || stage === 'D';
        const j = stage === 'A' ? (r.x % 7) - 3 : 0;
        return (
          <rect
            key={r.id}
            className={on && stage !== 'A' && stage !== 'B' ? 'kon' : ''}
            x={r.x + j}
            y={r.y - j}
            width={r.w}
            height={r.h}
          />
        );
      })}
      {stage === 'D' &&
        ROOMS.filter((r) => !r.dashed).map((r) => (
          <circle key={r.id} className="kp" cx={r.x + r.w / 2} cy={r.y + r.h / 2} r={22} />
        ))}
    </svg>
  );
}

export default function PublicLanding() {
  const { currentLanguage } = useLanguage();
  const copy = useMemo(() => getLandingCopy(currentLanguage), [currentLanguage]);

  const [selectedMillId, setSelectedMillId] = useState<'rice' | 'sugar' | 'flour' | 'dal' | 'oil'>('rice');
  const [selectedRoomId, setSelectedRoomId] = useState('weigh');
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [scrollMarkPct, setScrollMarkPct] = useState(0);
  const [drawFirst, setDrawFirst] = useState('gate');
  const [millName, setMillName] = useState('');
  const [formSent, setFormSent] = useState(false);

  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
      setScrollMarkPct(pct);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = stepRefs.current.indexOf(e.target as HTMLLIElement);
            if (idx >= 0) setActiveStepIdx(idx);
          }
        });
      },
      { rootMargin: '-40% 0px -40% 0px' }
    );
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const activeMill = MILL_TYPES.find((m) => m.id === selectedMillId) || MILL_TYPES[0];
  const baseRoom = ROOMS.find((r) => r.id === selectedRoomId) || ROOMS[1];
  const selectedRoom: RoomItem = {
    ...baseRoom,
    ...(activeMill.roomOverrides[baseRoom.id] || {}),
  };
  const activeLotStep = LOT_STEPS[activeStepIdx] || LOT_STEPS[0];
  const activeLotRoom = ROOMS.find((r) => r.id === activeLotStep[0]) || ROOMS[0];
  const traceProgress = useMemo(() => {
    const stop = STOPS[activeLotStep[0]];
    if (!stop) return 0;
    const keys = Object.keys(STOPS);
    const idx = keys.indexOf(activeLotStep[0]);
    return idx >= 0 ? (idx + 1) / keys.length : 1;
  }, [activeLotStep]);

  const cycleRoom = (dir: -1 | 1) => {
    const idx = ROOMS.findIndex((r) => r.id === selectedRoomId);
    const next = (idx + dir + ROOMS.length) % ROOMS.length;
    setSelectedRoomId(ROOMS[next].id);
  };

  return (
    <div className="interp-site min-h-screen">
      {/* Sticky Ruler + Common Navbar */}
      <header className="top">
        <div className="tape" aria-hidden="true">
          <svg viewBox="0 0 1440 30" preserveAspectRatio="none">
            {Array.from({ length: 181 }, (_, i) => {
              const x = i * 8;
              const big = i % 10 === 0;
              const mid = i % 5 === 0;
              return (
                <g key={i}>
                  <line className="tick" x1={x} x2={x} y1={0} y2={big ? 14 : mid ? 10 : 6} />
                  {big && i > 0 && (
                    <text x={x + 3} y={25}>
                      {i / 10}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <span className="mark" style={{ left: `${scrollMarkPct}%` }} />
        </div>

        <div className="bar">
          <div className="wrap">
            <a className="word" href="#top">
              <b>Interp</b>
              <span>by Kognos</span>
            </a>

            <nav aria-label="Page">
              <a href="#plan">{copy.nav_plan}</a>
              <a href="#lot">{copy.nav_lot}</a>
              <a href="#teams">{copy.nav_teams}</a>
              <a href="#faq">{copy.nav_faq}</a>
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              <LanguageSelector />
              <a className="btn alt" href="#visit">
                {copy.btn_visit}
              </a>
              <Link className="btn outline" href="/login">
                {copy.btn_login}
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="hero wrap" id="plan">
          <div className="hero-head">
            <div>
              <h1>{copy.hero_title}</h1>
              <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Mill types">
                {MILL_TYPES.map((m) => {
                  const active = m.id === selectedMillId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedMillId(m.id)}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-bold uppercase tracking-wider border-[1.5px] border-[#11213a] transition cursor-pointer ${
                        active
                          ? 'bg-[#ffbd3b] text-[#11213a]'
                          : 'bg-[#fffaf0] text-[#11213a] hover:bg-[#efe8db]'
                      }`}
                    >
                      {copy.mill_labels[m.id] || m.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="hero-side">
              <p className="lead">{selectedMillId === 'rice' ? copy.hero_lead : activeMill.lead}</p>
              <div className="acts">
                <a className="btn" href="#visit">
                  <span>{copy.btn_visit}</span>
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </a>
                <a className="link" href="#lot">
                  <span>{copy.hero_follow}</span>
                  <svg viewBox="0 0 24 24">
                    <path d="M12 5v14m-6-6 6 6 6-6" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="hero-plan">
            <div>
              <SitePlanSvg
                hatchId="hatch-a"
                activeId={selectedRoomId}
                onSelect={setSelectedRoomId}
                roomNames={copy.room_names}
                roomWhos={copy.schedule_who}
                dryingYardLabel={copy.drying_yard}
              />
              <ul className="keys" aria-label="Rooms">
                {ROOMS.map((r, i) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={selectedRoomId === r.id}
                      onClick={() => setSelectedRoomId(r.id)}
                    >
                      <b>{i + 1}</b>
                      {copy.room_names[r.id] || r.name}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="plan-foot">
                <span className="mono">{activeMill.scaleNote}</span>
                <span>{copy.plan_foot}</span>
              </div>
            </div>

            <aside className="card" aria-live="polite">
              <div className="card-top">
                <span>{copy.room_names[selectedRoom.id] || selectedRoom.name}</span>
                <span className="mono">{copy.example_tag}</span>
              </div>
              <div className="card-body">
                <h3>{selectedMillId === 'rice' ? (copy.room_questions[selectedRoom.id] || selectedRoom.q) : selectedRoom.q}</h3>
                <p className="rec">
                  <b>{selectedRoom.rec}</b>
                  <span className="mono">{selectedRoom.tag}</span>
                </p>
                <table>
                  <tbody>
                    {selectedRoom.rows.map(([k, v, hi]) => (
                      <tr key={k} className={hi ? 'hi' : undefined}>
                        <th scope="row">{k}</th>
                        <td>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="note">{selectedMillId === 'rice' ? (copy.room_notes[selectedRoom.id] || selectedRoom.note) : selectedRoom.note}</p>
                <p className="used">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {selectedRoom.dev === 'Computer' ? (
                      <path d="M3 5h18v11H3zM8 20h8M12 16v4" />
                    ) : (
                      <path d="M7 2h10v20H7zM11 18h2" />
                    )}
                  </svg>
                  {copy.schedule_who[selectedRoom.id] || selectedRoom.who}
                </p>
              </div>
              <div className="card-nav">
                <button type="button" aria-label="Previous room" onClick={() => cycleRoom(-1)}>
                  <svg viewBox="0 0 24 24">
                    <path d="M19 12H5m6-6-6 6 6 6" />
                  </svg>
                </button>
                <span>{copy.room_names[selectedRoom.id] || selectedRoom.name}</span>
                <button type="button" aria-label="Next room" onClick={() => cycleRoom(1)}>
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </button>
              </div>
            </aside>
          </div>
        </section>

        {/* Five things */}
        <section className="band" id="changes">
          <div className="wrap">
            <div className="head">
              <h2>{copy.h_changes}</h2>
            </div>
            <ol className="clouds">
              {copy.before_after.map(([oldTxt, newTxt], i) => (
                <li key={i}>
                  <div className="cloud-head">
                    <span className="num">0{i + 1}</span>
                    <span>{copy.before_interp}</span>
                  </div>
                  <p className="old">
                    <span>{oldTxt}</span>
                  </p>
                  <div className="new">
                    <span className="new-tag">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                      {copy.with_interp}
                    </span>
                    <p>{newTxt}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Trace one lot */}
        <section className="band trace" id="lot">
          <div className="wrap">
            <div className="head">
              <h2>{copy.h_lot}</h2>
              <p>{copy.p_lot}</p>
            </div>
            <div className="trace-grid">
              <div className="trace-stage">
                <SitePlanSvg
                  hatchId="hatch-b"
                  activeId={activeLotStep[0]}
                  showTrace
                  progress={traceProgress}
                  roomNames={copy.room_names}
                  roomWhos={copy.schedule_who}
                  dryingYardLabel={copy.drying_yard}
                />
                <div className="readout">
                  <span className="mono">{copy.room_names[activeLotRoom.id] || activeLotRoom.name}</span>
                  <b>{activeLotStep[2]}</b>
                </div>
              </div>
              <ol className="steps">
                {LOT_STEPS.map(([id, line, fig], idx) => {
                  const r = ROOMS.find((x) => x.id === id) || ROOMS[0];
                  return (
                    <li
                      key={id}
                      ref={(el) => {
                        stepRefs.current[idx] = el;
                      }}
                      className={activeStepIdx === idx ? 'on' : undefined}
                      onClick={() => setActiveStepIdx(idx)}
                    >
                      <h3>{copy.room_questions[id] || r.q}</h3>
                      <p>{copy.lot_lines[idx] || line}</p>
                      <div className="meta">
                        <strong>{fig}</strong>
                        <span className="mono">{copy.schedule_who[id] || r.who}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* Teams */}
        <section className="band teams" id="teams">
          <div className="wrap">
            <div className="head">
              <h2>{copy.h_teams}</h2>
              <p>{copy.p_teams}</p>
            </div>
            <table className="sheet-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr">Key plan</span>
                  </th>
                  <th scope="col">{copy.th_room}</th>
                  <th scope="col">{copy.th_who}</th>
                  <th scope="col">{copy.th_what}</th>
                </tr>
              </thead>
              <tbody>
                {SCHEDULE.map(([rm, who, what, id]) => (
                  <tr key={rm}>
                    <td className="kpc">
                      <Keyplan id={id} />
                    </td>
                    <th scope="row">{copy.room_names[id] || rm}</th>
                    <td>{copy.schedule_who[id] || who}</td>
                    <td>{copy.schedule_what[id] || what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Evening */}
        <section className="band" id="evening">
          <div className="wrap evening-grid">
            <div>
              <h2>{copy.h_evening}</h2>
              <ul className="points">
                <li>{copy.ev_p1}</li>
                <li>{copy.ev_p2}</li>
                <li>{copy.ev_p3}</li>
              </ul>
            </div>
            <div className="detail">
              <div className="phone">
                <div className="ph-top">
                  <span>Interp</span>
                  <span className="mono">{EVENING.when}</span>
                </div>
                <ul>
                  {EVENING.rows.map(([k, s, v]) => (
                    <li key={k}>
                      <span>
                        {k}
                        {s && <small>{s}</small>}
                      </span>
                      <b>{v}</b>
                    </li>
                  ))}
                </ul>
                <p className="alert">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3 22 20H2zM12 10v4M12 17v.5" />
                  </svg>
                  {EVENING.alert}
                </p>
                <p className="mono ex">Example</p>
              </div>
              <div className="bubble">
                <i>A</i>
                {copy.ev_detail}
              </div>
            </div>
          </div>
        </section>

        {/* Revisions */}
        <section className="band start" id="start">
          <div className="wrap">
            <div className="head">
              <h2>{copy.h_start}</h2>
              <p>{copy.p_start}</p>
            </div>
            <table className="sheet-table">
              <thead>
                <tr>
                  <th scope="col">{copy.th_rev}</th>
                  <th scope="col">
                    <span className="sr">Drawing</span>
                  </th>
                  <th scope="col">{copy.th_step}</th>
                  <th scope="col">{copy.th_happens}</th>
                </tr>
              </thead>
              <tbody>
                {copy.revisions.map(([rev, step, desc]) => (
                  <tr key={rev}>
                    <th scope="row" className="mono">
                      {rev}
                    </th>
                    <td className="kpc">
                      <Keyplan id="mill" stage={rev} />
                    </td>
                    <td>
                      <strong>{step}</strong>
                    </td>
                    <td>{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Notes */}
        <section className="band" id="notes">
          <div className="wrap">
            <div className="head">
              <h2>{copy.h_notes}</h2>
            </div>
            <ol className="notes">
              {copy.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ol>
          </div>
        </section>

        {/* FAQ */}
        <section className="band faq" id="faq">
          <div className="wrap">
            <div className="head">
              <h2>{copy.h_faq}</h2>
            </div>
            <div>
              {copy.faqs.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Book a visit */}
        <section className="band" id="visit">
          <div className="wrap visit-grid">
            <div className="head-copy">
              <h2>{copy.h_visit}</h2>
              <p>{copy.p_visit}</p>
            </div>
            <form
              className="tb"
              onSubmit={(e) => {
                e.preventDefault();
                if (e.currentTarget.reportValidity()) setFormSent(true);
              }}
            >
              <div className="tb-title bg-[#11213a] text-[#fffaf0] px-4 py-3 flex justify-between items-center col-span-full">
                <b className="font-bold uppercase tracking-wide">{copy.f_title}</b>
                <span className="mono text-xs text-[#ffe3a3]">{copy.f_sheet}</span>
              </div>
              {!formSent ? (
                <>
                  <div className="cell">
                    <label htmlFor="f-name">{copy.f_name}</label>
                    <input id="f-name" name="name" required placeholder={copy.placeholders.name} />
                  </div>
                  <div className="cell">
                    <label htmlFor="f-mill">{copy.f_mill}</label>
                    <input
                      id="f-mill"
                      name="mill"
                      required
                      value={millName}
                      onChange={(e) => setMillName(e.target.value)}
                      placeholder={copy.placeholders.mill}
                    />
                  </div>
                  <div className="cell">
                    <label htmlFor="f-town">{copy.f_town}</label>
                    <input id="f-town" name="town" placeholder={copy.placeholders.town} />
                  </div>
                  <div className="cell">
                    <label htmlFor="f-phone">{copy.f_phone}</label>
                    <input id="f-phone" name="tel" type="tel" required placeholder={copy.placeholders.phone} />
                  </div>
                  <fieldset>
                    <legend>{copy.f_legend}</legend>
                    <div className="chips">
                      {copy.chips.map(([val, label]) => (
                        <label key={val} className={drawFirst === val ? 'on' : undefined}>
                          <input
                            type="radio"
                            name="first"
                            value={val}
                            checked={drawFirst === val}
                            onChange={() => setDrawFirst(val)}
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="go">
                    <small>{copy.f_scale}</small>
                    <button className="btn" type="submit">
                      <span>{copy.btn_visit}</span>
                      <svg viewBox="0 0 24 24">
                        <path d="M5 12h14m-6-6 6 6-6 6" />
                      </svg>
                    </button>
                  </div>
                </>
              ) : (
                <div className="sent">
                  <h3>{copy.f_sent_title}</h3>
                  <p>
                    We will call you to fix a day for <b>{millName || 'your mill'}</b>.
                  </p>
                  <button
                    type="button"
                    className="btn w-fit"
                    onClick={() => {
                      setFormSent(false);
                      setMillName('');
                    }}
                  >
                    {copy.f_sent_again}
                  </button>
                </div>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="f-grid">
            <div className="f-brand">
              <div className="big" aria-hidden="true">
                Interp
              </div>
              <span className="tag">by Kognos Infosystem</span>
              <p>{copy.footer_desc}</p>
            </div>
            <div className="f-col">
              <h4>{copy.footer_plan}</h4>
              <ul>
                <li>
                  <a href="#plan">{copy.nav_plan}</a>
                </li>
                <li>
                  <a href="#lot">{copy.nav_lot}</a>
                </li>
                <li>
                  <a href="#teams">{copy.nav_teams}</a>
                </li>
                <li>
                  <a href="#faq">{copy.nav_faq}</a>
                </li>
              </ul>
            </div>
            <div className="f-col">
              <h4>{copy.footer_modules}</h4>
              <ul>
                <li>
                  <a href="#visit">{copy.footer_mod_links[0]}</a>
                </li>
                <li>
                  <a href="#visit">{copy.footer_mod_links[1]}</a>
                </li>
                <li>
                  <a href="#visit">{copy.footer_mod_links[2]}</a>
                </li>
                <li>
                  <Link href="/login">{copy.footer_portal}</Link>
                </li>
              </ul>
            </div>
            <div className="f-col">
              <h4>{copy.footer_contact}</h4>
              <div className="f-meta">
                Kognos Infosystem
                <br />
                Dwarka, New Delhi
                <br />
                <a
                  href="mailto:info@kognosinfosystem.com"
                  style={{ color: 'var(--cream)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
                >
                  info@kognosinfosystem.com
                </a>
              </div>
            </div>
          </div>
          <div className="f-bottom">
            <span>{copy.footer_rights}</span>
            <span>Scale 1 : 500 &middot; Sheet 1 of 1</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
