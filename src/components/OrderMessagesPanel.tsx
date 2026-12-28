'use client';

import React, { useState } from 'react';
import { MessageSquare, Loader2, AlertCircle, Send } from 'lucide-react';
import { apiSendOrderMessage, OrderDetail } from '../lib/api';
import { useT } from '../lib/i18n';

const MESSAGE_MAX = 2000;

/** El último mensaje es de la tienda: el cliente aún no ha contestado. */
export const awaitsReply = (o: OrderDetail) => {
  const m = o.messages || [];
  return m.length > 0 && m[m.length - 1].from === 'shop';
};

/**
 * Mensajes del pedido dentro de su detalle en "Mi cuenta": lo que la tienda le ha
 * escrito sobre el pedido (también le llega por correo) y sus respuestas. Solo se
 * contesta a un hilo que abrió la tienda; la respuesta llega al panel.
 */
export default function OrderMessagesPanel({ order, onUpdated }: { order: OrderDetail; onUpdated: (o: OrderDetail) => void }) {
  const t = useT();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const messages = order.messages || [];
  if (messages.length === 0) return null;

  const canSend = text.trim().length >= 2 && !sending;

  const submit = async () => {
    setError(null);
    if (!canSend) return;
    setSending(true);
    const { messages: updated, error: err } = await apiSendOrderMessage(order.id, text.trim());
    setSending(false);
    if (err || !updated) { setError(err || t('No hemos podido enviar tu mensaje.')); return; }
    onUpdated({ ...order, messages: updated });
    setText('');
    setSent(true);
  };

  return (
    <div className="mb-5 space-y-2">
      <h4 className="font-mono text-[10px] font-bold uppercase text-text-muted tracking-wider flex items-center gap-1.5">
        <MessageSquare className="w-3.5 h-3.5" /> {t('Mensajes sobre este pedido')}
      </h4>

      <div className="space-y-2">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3 rounded-xl border space-y-1 ${m.from === 'shop' ? 'bg-background/60 border-card-border mr-6' : 'bg-accent/10 border-accent/40 ml-6'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase text-foreground">{m.from === 'shop' ? t('Escapes y Más') : t('Tú')}</span>
              <span className="text-[10px] font-mono text-text-muted">{new Date(m.createdAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <p className="text-[11px] font-mono text-foreground whitespace-pre-wrap break-words">{m.text}</p>
          </div>
        ))}
      </div>

      {order.canMessage && (
        <div className="p-3.5 bg-background/60 border border-card-border rounded-xl space-y-2.5">
          <label htmlFor={`order-msg-${order.id}`} className="block text-[10px] font-mono font-bold uppercase text-text-muted">{t('Tu respuesta')}</label>
          <textarea
            id={`order-msg-${order.id}`}
            value={text}
            onChange={(e) => { setText(e.target.value); setSent(false); }}
            rows={3}
            maxLength={MESSAGE_MAX}
            placeholder={t('Escribe aquí tu respuesta…')}
            className="w-full bg-card border border-card-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-accent"
          />
          {error && (
            <p role="alert" className="flex items-start gap-1.5 text-[11px] font-mono text-red-600 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {t(error)}
            </p>
          )}
          {sent && !error && (
            <p role="status" className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{t('Mensaje enviado. Te contestaremos por aquí y por correo.')}</p>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            className="w-full flex items-center justify-center gap-2 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl hover:bg-accent-hover transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {t('Enviar respuesta')}
          </button>
        </div>
      )}
    </div>
  );
}
