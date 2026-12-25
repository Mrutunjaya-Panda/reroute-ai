import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

// A new identity or mutation invalidates every outstanding older response.
export function useLive(path, interval=10000, onLoss) {
  const [state,set] = useState({});
  const control = useRef({});
  const loss = useRef(onLoss);
  useEffect(()=>{ loss.current = onLoss; });
  useEffect(()=>{
    if (!path) return;
    let timer, current, closed=false, delay=interval;
    function publish(data) {
      if (closed) return;
      set(old => old.path===path && data.conversationId === old.data?.conversationId && data.revision < old.data?.revision
        ? old : {path,data,at:new Date()});
    }
    function reset() { clearTimeout(timer); current?.abort(); current=null; }
    async function read() {
      if (current || closed) return;
      clearTimeout(timer);
      const controller = current = new AbortController();
      const {signal} = controller;
      try {
        const data = await api(path,{signal});
        if (!signal.aborted) { publish(data); delay=interval; }
      } catch(error) {
        if (signal.aborted) return;
        const clear = [401,403,404].includes(error.status);
        set(old => ({...(!clear && old.path===path && old),path,error}));
        if (clear && error.status!==404) loss.current?.();
        delay=Math.min(30000,delay*2);
      } finally {
        if (current===controller) { current=null; if(interval) timer=setTimeout(read,delay); }
      }
    }
    control.current={refresh:read,update:data=>{reset();publish(data);read();},clear:()=>{reset();set({});}};
    read();
    window.addEventListener('focus',read);
    window.addEventListener('online',read);
    return ()=>{closed=true;reset();window.removeEventListener('focus',read);window.removeEventListener('online',read);};
  },[path,interval]);
  return { ...(state.path===path && state), refresh:()=>control.current.refresh?.(),
    update:data=>control.current.update?.(data),clear:()=>control.current.clear?.() };
}
