'use client';

import React from 'react';
import { Loader2, Printer } from 'lucide-react';
import dispatchService from '../../../services/dispatchService';
import { Badge, ErrorBanner, Modal, PrimaryButton, formatINR, formatKg, ghostBtnCls, pick, titleCase, useLoad, type Row } from '../production/ProductionUi';
import { formatDateTime } from '../../../lib/inward';

/** The backend sends the barcode as Base64, with or without the data: prefix. */
function barcodeSrc(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (s.startsWith('data:')) return s;
  const mime = s.startsWith('PHN2Zy') || s.startsWith('PD94') ? 'image/svg+xml' : 'image/png';
  return `data:${mime};base64,${s}`;
}

const show = (v: unknown, fmt?: (x: never) => string) => (v === undefined ? '—' : fmt ? fmt(v as never) : String(v));

function sections(p: Row): [string, [string, string][]][] {
  const get = (...keys: string[]) => pick(p, keys);
  return [
    ['Buyer', [
      ['Name', show(get('buyer_name', 'buyer.name'))],
      ['Phone', show(get('buyer_phone', 'buyer.phone', 'buyer.mobile'))],
      ['Address', show(get('buyer_address', 'buyer.address'))],
    ]],
    ['Truck', [
      ['Vehicle', show(get('vehicle_number'))],
      ['Driver', show(get('driver_name'))],
      ['Driver phone', show(get('driver_phone'))],
      ['Transporter', show(get('transporter_name'))],
    ]],
    ['Load', [
      ['Godown', show(get('godown_name', 'source_godown_name', 'source_godown.name', 'godown.name'))],
      ['Bags', show(get('total_bags', 'bags', 'loaded_bags'))],
      ['Net weight', show(get('net_weight_kg', 'total_weight_kg', 'total_kg', 'weight_kg'), formatKg)],
    ]],
    ['Payment', [
      ['Mode', show(get('payment_mode', 'payment.payment_mode'))],
      ['Advance paid', show(get('advance_paid_amount', 'payment.advance_paid_amount'), formatINR)],
      ['Pending', show(get('pending_amount', 'payment.pending_amount'), formatINR)],
      ['Status', show(get('payment_status', 'payment.payment_status'), titleCase)],
    ]],
  ];
}

/** Prints on a clean page. Built with textContent so record values are never parsed as HTML. */
function printPass(p: Row) {
  const w = window.open('', '_blank', 'width=720,height=900');
  if (!w) return;
  const d = w.document;
  const add = (parent: HTMLElement, tag: string, text = '', css = '') => {
    const el = d.createElement(tag);
    el.textContent = text;
    el.style.cssText = css;
    parent.appendChild(el);
    return el;
  };
  const number = show(pick(p, ['gate_pass_number']));
  d.title = `Gate pass ${number}`;
  d.body.style.cssText = 'font-family:system-ui,sans-serif;margin:24px;color:#000';
  add(d.body, 'h2', 'Outbound Gate Pass', 'margin:0;text-align:center');
  add(d.body, 'p', `${number} · ${show(pick(p, ['dispatch_number']))}`, 'text-align:center;font-weight:700');
  for (const [title, rows] of sections(p)) {
    add(d.body, 'h4', title, 'margin:14px 0 4px;border-bottom:1px solid #000');
    for (const [k, v] of rows) add(d.body, 'div', `${k}: ${v}`, 'font-size:13px;line-height:1.6');
  }
  const src = barcodeSrc(pick(p, ['barcode_image', 'barcode']));
  if (src) {
    const img = add(d.body, 'img', '', 'display:block;margin:20px auto;max-width:100%') as HTMLImageElement;
    img.onload = () => w.print();
    img.src = src;
  } else w.print();
}

export default function GatePassModal({ dispatchId, onClose }: { dispatchId: string; onClose: () => void }) {
  const { data, loading, error } = useLoad(() => dispatchService.getGatePass(dispatchId), [dispatchId]);
  const src = barcodeSrc(pick(data, ['barcode_image', 'barcode']));

  return (
    <Modal title="Outbound gate pass" subtitle={String(pick(data, ['dispatch_number']) ?? `Dispatch #${dispatchId}`)} onClose={onClose} size="lg">
      <div className="space-y-4 text-xs">
        {loading && <p className="py-6 text-center text-slate-500"><Loader2 className="inline w-4 h-4 animate-spin mr-2" />Loading gate pass…</p>}
        <ErrorBanner text={error} />
        {data && (
          <>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-center space-y-2">
              <div className="font-mono text-base font-black text-slate-900 dark:text-white">{show(pick(data, ['gate_pass_number']))}</div>
              {src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="Gate pass barcode" className="mx-auto max-h-28 max-w-full rounded bg-white p-2" />
              )}
              {pick(data, ['gate_exit_at']) !== undefined && (
                <div><Badge value="EXITED" tone="emerald" /> <span className="text-slate-500">{formatDateTime(String(pick(data, ['gate_exit_at'])))}</span></div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sections(data).map(([title, rows]) => (
                <div key={title} className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-white">{title}</h4>
                  {rows.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <span className="text-slate-500">{k}</span>
                      <span className="font-semibold text-right text-slate-900 dark:text-white break-words">{v}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtnCls}>Close</button>
          {data && <PrimaryButton icon={<Printer className="w-4 h-4" />} onClick={() => printPass(data)}>Print</PrimaryButton>}
        </div>
      </div>
    </Modal>
  );
}
